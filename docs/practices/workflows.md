# Workflows

Every repository runs its CI and its governance through the workflow files under `.github/workflows/`. The shared steps live in kit/workflows as composite actions and reusable workflows, and each repository calls them, pinned to one release. This page covers the caller workflows every repository writes. Writing an action of kit/workflows follows its [contributing guide](https://github.com/a-novel-kit/workflows/blob/master/CONTRIBUTING.md).

## Choose the surface

- **A composite action of kit/workflows** packages steps that run inside any repository's job, such as `go-actions/test-go`.
- **A reusable workflow of kit/workflows**, named `<name>-run.yaml`, packages whole jobs with their own permissions and secrets. Each repository ships a thin caller, so the engine lives in one place: `gates.yaml` calls `gates-run.yaml`.
- **A repository-local composite action**, at `.github/actions/<name>/action.yml`, holds steps that several jobs of one repository share and no other repository needs, such as `run-migrations` in the services. A job calls it as `uses: $/.github/actions/<name>`, which resolves at the running commit without a checkout, on runner 2.336.0 or newer. A job still checks out when a later step reads repository files.

GitHub evaluates every <span v-pre>`${{ }}`</span> of a composite action's file when it loads the action, comments and descriptions included, and an action has no `vars`, `secrets`, `needs`, `matrix` or `strategy` context. One such expression anywhere in the file fails every job that uses it with `Unrecognized named-value`. Read those values in the workflow and pass them in as inputs.

## Triggers

`main.yaml` is a repository's CI. Libraries, the stack and kit/workflows run it on every branch push, ignoring tags:

```yaml
on:
  push:
    tags-ignore: ["**"]
    branches: ["**"]
```

uikit, nodelib and ui-assets also run on `merge_group`, and leave the merge queue's branches out of `push`, since the queue's own run already covers them:

```yaml
on:
  merge_group:
  push:
    branches: ["**", "!gh-readonly-queue/**"]
    tags-ignore: ["**"]
```

Services, platforms and infra run it on pull requests instead, so adding a label starts a run. `with-feature-env` and the labels that approve one head need it:

```yaml
on:
  push:
    tags-ignore: ["**"]
    branches: [master]
  pull_request:
    types: [opened, synchronize, reopened, labeled, unlabeled]
  merge_group:
```

service-profile builds its release in `main.yaml`, so its `push` trigger takes `tags: ["v*"]` in place of `tags-ignore`. A tag's run builds and pushes the release images as a pull request's run builds them, then its jobs limited to tags publish the JavaScript client and ask infra to pin the images. The other services and the platforms ignore tags in `main.yaml`, and the tag's run of `release.yaml` publishes.

- **A pull request run builds a merge commit.** On a pull request, `github.sha` is GitHub's temporary merge of the head into the base, `refs/pull/<n>/merge`. Anything bound to the head uses `github.event.pull_request.head.sha`: a commit status, a label approval, a release proof. A job that must test exactly the approved commit checks it out by that SHA. `node-actions/setup-node` checks out the event's commit, so the Node lanes test the merge commit as the Go lanes do, while `test-playwright` and `lint-translations` take the head SHA, since their approval labels bind the head. `pull-bot` defaults to `github.head_ref`, the branch tip, which a push can move mid-run.
- **Join the workflow that answers the event.** Each workflow an event matches starts a run of its own, and during a GitHub incident every run waits in one queue. Put a new job in the workflow that already answers its event, as `check-dependencies.yaml` carries the `revoke-labels` job. Checks that share a trigger run as steps of one job, each with <span v-pre>`if: ${{ !cancelled() && … }}`</span>, so a failing check leaves the others reporting.
- **List the branches of a `workflow_run` trigger** that only some branches need, under `branches:`. A job's `if:` still starts the run.
- **A required check keeps a workflow whose runs never skip it.** A newer run on the same head that skips the job reports `skipped`, which passes. In infra, a label event therefore reruns every job.
- **Never rely on `schedule:` for a deadline.** GitHub starts scheduled workflows hours late. A workflow that must run on time takes `workflow_dispatch`, and a Cloud Scheduler job dispatches it from the list in infra's bootstrap root. A workflow whose late start costs nothing, such as `renovate.yaml`, keeps `schedule:`. A poll reads the window since its caller's last successful run, so a late or failed tick is caught up rather than lost.

## Job names are check contexts

A job's required-check context is its `name`, or its ID when it has none, and every job of `main.yaml` becomes a required check, as [Configure repositories](/sysadmins/repositories#required-checks) explains.

- **Name a job by its lane**: `lint-go`, `test-go`, `lint-js`, `test-js`, `lint-proto`, `generated-go`, and the `build-*` and `report-*` families. A bare verb such as `test` collides in a repository holding both Go and JavaScript.
- **Never take the name of a check an App posts**: `merge-gate`, `epic-freeze` and `review-gate`. `gates.yaml` names its job `evaluate` for that reason.
- **Keep matrices and reusable-workflow calls out of `main.yaml`.** They report under another context than the job's ID, so the required check never reports. Give each lane a plain job calling a composite action, as infra gives each root its own `plan-<root>` job.
- **Prefix a reporting job with `report-`.** Coverage uploads and other post-run reports gate nothing.

Adding, renaming or removing a job changes the required set once the change reaches `master`, as [stranded and stale checks](/sysadmins/repositories#required-checks) describe.

## The job graph

A `needs:` edge has two uses:

- **Data flow.** The downstream job consumes what the upstream one produces: an image digest read as `needs.build-database.outputs.digest`, the coverage the test jobs leave for `report-codecov`, a file on disk. `generic-actions/codecov` downloads every artifact of its run when it gets no artifact ID, so `report-codecov` needs its test jobs and threads no ID.
- **One build gate.** Every repository of both organizations draws on one pool of runners, so a test or image job started on code that does not compile holds a runner another run waits for. Gate the long jobs, tests, browser suites and container builds, on the cheap jobs whose failure makes their result worthless: the build and the type check. platform-studio gates its `test-*` jobs and `build-platform` on `[build-js, lint-types]`.

Keep the graph to three stages: cheap checks with no `needs:`, the gated heavy jobs, then the `report-*` jobs that read their output. Each stage adds its slowest job to every run, green runs included, so chain no further. Pick gates that finish within the slowest cheap job, so gating adds no wall time. Leave style, lint, audit and scan jobs out of the gate: their failure leaves a test run valid, and gating on them hides test failures until the next push.

**A gate is a required check that always runs.** A job whose `needs:` failed or was skipped is skipped too, and GitHub counts `skipped` as passing. Never gate on a `report-*` job, a job limited to `master`, or one whose `if:` can skip it, such as `lint-translations`: its skip passes every job behind it.

Rewiring `needs:` never changes a required check, since the set comes from the job list rather than the graph. Leave these general reasons out of a `main.yaml`, and comment only what is specific to that file, such as why its database needs a longer health timeout.

## Permissions

Declare a `permissions` block on every job, `{}` included: a job without one inherits the repository default, which is wider than it needs.

- Read-only is the floor: `contents: read`.
- Image and npm publishing add `packages: write`, `attestations: write` and `id-token: write`. A `packages: write` token writes the repository's packages from any ref, so no environment or ruleset guards a registry: the attestation is what marks a release's output.
- A job whose action mints its own App token declares `permissions: {}`, since the default token goes unused.

## Secrets and environments

A workflow reads `vars.*` and `secrets.*`, and passes them to an action as inputs.

- **App client IDs are organization variables**: `AGENT_BOT_CLIENT_ID` for governance work, `DEPENDENCY_BOT_CLIENT_ID` for every pull request the Dependencies App opens.
- **Their private keys and `BWS_READ_TOKEN` live in each repository's `governance` environment**, which the GitHub root fills from Secret Manager. A job that reads one names the environment without recording a deployment:

  ```yaml
  environment: { name: governance, deployment: false }
  ```

  The environment admits only the default branch, and the release lines where rulesets guard them, so a feature branch that brings back an old workflow reads no key. A job calling a reusable workflow passes the secret by name, and the called job names the environment.

- **The release App's key lives only in the `release` environment**, whose deployment waits for a reviewer. A platform's tag build reads its source-map upload key from a `sourcemaps` environment, which opens on the same refs as `governance` with no reviewer.
- **A scoped organization secret reads empty on the pull request that adds it.** A repository receives it only once one of its default-branch workflows names it and the GitHub root's sweep has run, as [scoped secret access](/sysadmins/repositories#scoped-secret-access) describes.
- **Reuse state from `master` only where no secret changes it.** Lint and test jobs may restore the caches `master` saves, and `build-actions/docker` restores the layer cache that default-branch pushes write. Infra's jobs that apply to production restore nothing, so their state lives and dies with the job. A release image build whose secret changes what a step does, such as a platform's source-map upload, sets `cache: "false"`: BuildKit leaves secrets out of its cache keys, so the tag's build could reuse `master`'s layer built without the secret and skip that step silently.
- **Keep a state change and its best-effort follow-up in separate jobs.** Infra's `downtime.yaml` writes the downtime in one job and sends its announcements in another: a failed announcement leaves the downtime green, and rerunning the failed jobs retries only the announcements.

## Pinning

- **Pin every `a-novel-kit/workflows` reference to one release tag**, the Renovate preset's included. Renovate moves them as one update, and each release is immutable, so its tag never moves.
- **Pin every other action to its release commit**, GitHub's own `actions/*` included, with the version beside it. Many run beside an App's private key, and a moved upstream tag would run new code there:

  ```yaml
  uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
  ```

  Resolve a new action's commit, and check that it is an immutable release or lies on the project's default branch:

  ```bash
  gh api repos/actions/checkout/commits/v7.0.1 --jq .sha
  ```

Renovate keeps both current. It pins an action still referenced by tag to that tag's commit and merges it alone, since the code stays the same. It moves the commit and the version together three days after a release, and holds for review the same version on another commit: that is a moved tag. `lint-workflows` runs zizmor, whose `unpinned-uses` audit refuses any other form.

## Concurrency

Add a `concurrency` group with `cancel-in-progress: true` only where a superseded run's result is worthless. A run that releases or deploys runs to completion.

- **Cancel only what a newer head supersedes.** A cancelled job on the current head stays red there, because the merge box shows each workflow's newest run. Services and platforms group by pull request, so a newer run cancels the older one, and every other run gets a group of its own:

  ```yaml
  concurrency:
    group: >-
      ${{ github.workflow }}-${{
        github.event.pull_request.number || github.run_id
      }}${{
        endsWith(github.event.action, 'labeled')
        && format('-{0}', github.run_id) || ''
      }}
    cancel-in-progress: true
  ```

- **Give each label event's run a group of its own**, as the last expression does. A pull request takes its labels in the second it opens, and GitHub can admit those runs to a shared group out of order, which cancels the newest and strands the required checks, as [CI checks](/process/ci#deep-dive-stranded-required-checks) shows.
- **Queue a job that several events rerun.** It runs in a group without cancellation, so its runs never overlap and the last one reads the latest state. Such a group holds one waiting run, which the next event cancels before it starts. Add `queue: max`, which keeps up to 100 runs waiting in order, when every event must run or when the triggers report on different commits. A `workflow_run`, `delete` or `schedule` run reports on the default branch's head, so a pull request run it replaced would stay cancelled on the pull request's head. `gates-run.yaml` queues for that reason.

## Governance workflows

Beside `main.yaml`, each repository carries the workflows that gate, approve, notify and recover its pull requests:

| Workflow                          | Does                                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------------------ |
| `gates.yaml`, `pr-relay.yaml`     | Run `merge-gate`, `epic-freeze` and `review-gate` on each pull request                           |
| `check-dependencies.yaml`         | Holds a person's manifest change, and removes privileged labels on push                          |
| `approve-pr.yaml`                 | Records an admin's approval of their own pull request                                            |
| `auto-approve-dependabot.yaml`    | Approves the bots' pull requests, as [Dependency updates](/process/dependency-updates) describes |
| `recover-prs.yaml`                | Requeues a pull request dropped on timeout, and rebases conflicting bots                         |
| `renovate.yaml`                   | Runs Renovate hourly, and on dispatch                                                            |
| `auto-assign-author.yaml`         | Assigns a person's pull request to its author                                                    |
| `lock-closed.yaml`                | Locks a conversation once it closes, and unlocks it on reopen                                    |
| `notify.yaml`, `notify-post.yaml` | Post the repository's reviews, CI and dependency events to the chat                              |
| `node-audit.yaml`                 | Audits a pnpm workspace's dependencies                                                           |
| `release.yaml`, `hotfix.yaml`     | Cut a release and backport to a released line, in a releasing repository                         |
| `clean-images.yaml`               | Deletes a service's or a platform's images once their branch is gone                             |

Each organization's `.github` repository adds the organization-wide ones: the release train, the Epic rollback, the reconcile of the board, the token-expiry check and the chat feeds for issues, stuck pull requests, warnings and the audit log. The bot-comment dispatcher lives in a-novel/.github and in a-novel-kit/stack, as [Comment as the bot](/cli/bot-comments) lists.

- **Each repository owns its copies**, and its `.github/CODEOWNERS` too. A new service or platform gets them from its template; any other repository copies them from a sibling of its class, as [Set up CI in an empty repository](/process/ci#set-up-ci-in-an-empty-repository) describes.
- **The logic lives in kit/workflows.** Each copy is a thin caller of a reusable workflow, so an engine change ships in one release. A change to the callers themselves lands in every copy, one pull request per repository.
- **Delete a "Managed by" banner** when you edit a copy that still carries one: it names a retired command.
- **Keep bot branches out of `renovate/`.** Renovate prunes the branches under its prefix that its configuration does not produce, and closes their pull requests. The Dependencies App's own pull requests use `chore/deps/`.
- **A bot commits through GitHub's API.** The `master` and release-line rulesets require signed commits, and GitHub signs only what an App creates through its API with no custom author. A commit made with git and pushed is unsigned, so its pull request stays blocked with every check green. Build the commit with the Git Data API (`git/trees`, `git/commits`, then the ref), as `refresh-apko-locks` does.

## Image builds

`build-actions/docker` builds an image, starts it and pushes it only once its healthcheck passes. It tags an image only on a push to `master`, on a release, or on a pull request carrying `with-feature-env`, which gets the moving `pr-<n>` tag. Every other build is pushed by digest, for the jobs of its run. The label is removed on the next push, like the other privileged labels, so the tag names the last head someone labeled. `main.yaml` must trigger on `labeled` for the label to build.

Keep each image's start flags in one `builds/` file passed as `run_args_file`, so every build of the image checks the same startup. A flag passed in one workflow only lets another release an image that never starts: json-keys v2.15.1 and genai v0.8.5 were tagged without a gRPC image, since only `main.yaml` passed an opt-out the new check required. The template and the services still pass `run_args` inline in each workflow, so the next change to an image's build moves its flags to the file.

`clean-images.yaml` deletes a pull request's `pr-<n>` image when it closes. A daily sweep takes the untagged builds and the tags of closed pull requests, merge-queue builds and old branch tags, sparing anything less than a day old, and `master`'s untagged builds from before the last minor release. Every tag, `master`'s builds since that release and open pull requests' images stay. A deleted version can be restored for 30 days.

## Verify a change

No local runner exists, so verification is reading plus CI.

- Run the repository's Prettier check: workflow YAML is formatted like any other file.
- Name each workflow and repository-local action in `lint-shell`'s `run_steps` input, which shellchecks every Bash `run:` step as its own script. actionlint never reads a composite action.
- Search a repository-local action for <span v-pre>`${{ vars.`</span>, <span v-pre>`${{ secrets.`</span>, <span v-pre>`${{ needs.`</span>, <span v-pre>`${{ matrix.`</span> and <span v-pre>`${{ strategy.`</span> before pushing. Nothing else catches them.
- Prove a refactor of an untested step against the old one: extract both `run:` scripts, stub the network commands (`gh`, `curl`, `gcloud`) with scripts that log their arguments, and compare the output, the step summary, the outputs and the calls across scenarios.
- Never dispatch `release.yaml` to test a change: it cuts a real release. Use its `dry_run` input.
- A new `main.yaml` job gates nothing on its own pull request: it becomes required after the merge.

## Pitfalls

- **An input interpolated into a `run:` script.** Bind it through `env:` and read it as a shell variable, so a value cannot be read as shell syntax.
- **`lfs: true` on a checkout that reads a few LFS files.** The checkout downloads every LFS object at the ref. Limit it with `lfs.fetchinclude` in the step's `env`, which `actions/checkout` passes to git, and run `git lfs checkout` after a second checkout over an existing tree. ui-assets' `lint-js` job does both:

  ```yaml
  env:
    GIT_CONFIG_COUNT: 1
    GIT_CONFIG_KEY_0: lfs.fetchinclude
    GIT_CONFIG_VALUE_0: <pattern>
  ```

- **An artifact another job downloads, uploaded without `overwrite: true`.** A rerun uploads it again under the same name, and `download-artifact` keeps the artifact of each name with the highest ID, which can be an earlier attempt's.
- **One `gh api` call per item.** Both organizations share a token's rate limit. Read the list once, with `--paginate` and `per_page=100` or one GraphQL query, and filter it in one pass.
- **Mixed kit/workflows tags in one repository.** The actions ship as a unit: move every reference to the same tag.
