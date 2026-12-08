# CI checks

Every repository runs its CI from `.github/workflows/main.yaml`, built from the shared actions of [a-novel-kit/workflows](https://github.com/a-novel-kit/workflows). CI confirms what you already verified on your machine; it is not where you find out whether the tests pass. A pull request merges once its required checks pass, a maintainer approves it, and the merge queue's run on the latest `master` passes too. [Workflows](/practices/workflows) covers writing a repository's workflows.

## When CI runs

| Repositories                        | `main` runs on                                                         |
| ----------------------------------- | ---------------------------------------------------------------------- |
| Services, platforms, infra          | Pull request events, label changes included, merge groups and `master` |
| Libraries, the stack, kit/workflows | Every branch push, the merge queue's included                          |

In a service or a platform, a branch pushed without a pull request runs nothing, and adding or removing a label runs CI again. The governance checks run from `gates.yaml` on pull request, review and merge group events.

## What gates a merge

The `master` ruleset requires a fixed set of checks plus the jobs of the repository's `main.yaml`:

- **`review-gate`** passes once a maintainer, an admin or the Agent App approved the pull request's head. It fails until then, so a lone `review-gate` failure means CI is green and the pull request waits for review.
- **`merge-gate`** holds a pull request whose Epic cannot land as a whole yet, and **`epic-freeze`** holds the rest of an Epic that landed partly. [The board](/process/board) explains Epics.
- **`check-dependencies`** holds a person's change to a dependency manifest until a reviewer adds `allow-dependency-change`, as [Dependency updates](/process/dependency-updates#your-own-dependency-changes) describes.
- **Every job of `main.yaml`**, except the `report-*` jobs and the jobs that run only on `master` or only on a tag.

Some checks gate nothing. `report-codecov` uploads coverage on every event, and no ruleset requires a Codecov status. `publish-docs` deploys `master`'s documentation after a merge.

A job added to `main.yaml` becomes required once it reaches `master`, within the 10 minutes the GitHub root's sweep takes, so it never gates its own pull request. Renaming or removing a job needs an admin's merge, as [Configure repositories](/sysadmins/repositories#required-checks) describes.

## Read a run

```bash
gh pr checks                       # the checks of the current branch's PR
gh run list --branch "$(git branch --show-current)" --limit 1
```

| State                       | Meaning                                                                                           |
| --------------------------- | ------------------------------------------------------------------------------------------------- |
| `queued`, `in_progress`     | Still running.                                                                                    |
| `completed` and `success`   | Passed.                                                                                           |
| `completed` and `failure`   | Read the failed step.                                                                             |
| `completed` and `cancelled` | A newer push superseded it, it timed out, or someone stopped it.                                  |
| `completed` and `skipped`   | A job it `needs` failed or skipped: fix that one. On a green run, only a job with an `if:` skips. |

List the failed jobs, then read only their failed steps. A full run log runs to thousands of lines:

```bash
RUN=1234567890
gh run view "$RUN" --json jobs \
  --jq '.jobs[] | select(.conclusion=="failure") | {name, databaseId}'
JOB=9876543210
gh run view "$RUN" --log-failed --job "$JOB" | tail -n 200
```

## Fix a failure

Reproduce the failure on your machine, fix it, and run the same check again before pushing. Push the fix as a new commit: amending would strand the run logs and the review threads on the old commit. Never skip a hook with `--no-verify` to get past a check, and never edit a workflow to silence one. A check that became obsolete is a change of its own, discussed with a maintainer.

## Service job map

The services share most of their jobs. The repository's own `main.yaml` is the reference for the rest.

| Job                          | Checks                                                          | Run it locally                   |
| ---------------------------- | --------------------------------------------------------------- | -------------------------------- |
| `check-migration-snapshots`  | Migrations and schema snapshots are append-only, on PRs only    | none                             |
| `generated-go`               | `go generate ./...` output is committed                         | `pnpm generate:go`               |
| `lint-go`                    | golangci-lint                                                   | `pnpm lint:go`                   |
| `lint-proto`                 | buf lint                                                        | `pnpm lint:proto`                |
| `lint-js`                    | Prettier, types, ESLint and the OpenAPI file                    | `pnpm lint:ci`                   |
| `lint-shell`                 | shellcheck on scripts and workflow `run:` steps                 | none                             |
| `lint-dockerfile`            | hadolint on Dockerfiles                                         | none                             |
| `lint-semgrep`               | The service layout rules golangci-lint cannot express           | [below](#lint-semgrep)           |
| `scan-secrets`               | gitleaks finds no credential in the tree                        | none                             |
| `lint-workflows`             | zizmor on workflows and actions                                 | none                             |
| `test-go`                    | Go unit tests in `internal/` and `cmd/`                         | `a-novel test --type=go -y`      |
| `test-pkg`                   | Go client integration tests in `pkg/go`                         | `a-novel test --type=go -y`      |
| `test-pkg-js`                | JS client integration tests in `pkg/js`                         | `a-novel test --type=pnpm -y`    |
| `build-database`             | The PostgreSQL image                                            | `a-novel build --type=podman -y` |
| `test-reproducible-database` | The database image rebuilds to the same digest                  | none                             |
| `build-<target>`             | Each target's image, such as `build-grpc` or `build-migrations` | `a-novel build --type=podman -y` |
| `build-js`                   | The REST client builds                                          | `pnpm build:rest`                |
| `report-codecov`             | Coverage upload; gates nothing                                  | none                             |
| `publish-docs`               | API documentation deploy, on `master` only                      | none                             |

`build-database` feeds `generated-go`, the test jobs and the target images. When it fails they all skip, so fix it first. A platform gates its tests and `build-platform` on `build-js` and `lint-types` the same way.

### lint-semgrep

`lint-semgrep` runs the `service` ruleset shipped in kit/workflows. Run it from the service's root with the image its action pins, in `security-actions/lint-semgrep/action.yaml`:

```bash
SEMGREP=1.188.0@sha256:6b9720fe4840fd9469f9189ce61a8cfa5ff6200c786e7ef5a822c3ec58f880c8
RULES=~/git-projects/a-novel/kit/workflows/security-actions/lint-semgrep/rules
podman run --rm -v "$PWD:/src:ro,z" -w /src -v "$RULES:/rules:ro,z" \
  "docker.io/semgrep/semgrep:$SEMGREP" \
  semgrep --config=/rules/service.yaml --metrics=off --error /src
```

From a git worktree, also mount the main checkout's `.git` at its own path.

## Failure classes

- **`generated-go`** fails with `go generate definitions are not up-to-date` when a `.proto` file or a mocked interface changed without `pnpm generate:go`. Regenerate, then commit the output as a `chore(gen): …` follow-up, since the change itself is already pushed.
- **`lint-go`, `lint-proto`, `lint-js`** name the files and lines. Run the same script, fix, and run it again until clean. A formatter is not a linter: `pnpm format` can pass while `lint-go` fails. When a finding does not reproduce, read [Deep dive: lint fails only in CI](#deep-dive-lint-fails-only-in-ci) before touching the code.
- **`test-go`** prints `--- FAIL: TestXxx`. Reproduce the one test with `go test ./internal/<package>/... -run TestXxx -v`, then decide which side is wrong: a new test asking for missing behavior, new code breaking an old test, or an assertion the intended behavior outdated.
- **`test-pkg` and `test-pkg-js`** run the clients against the running service. Rule out a [flake](#flakes-and-reruns) first. A real failure usually means contract drift: the gRPC handler against `pkg/go`, or the REST handler, `openapi.yaml` and `pkg/js` against each other, as [the layers a change touches](/practices/go-services#find-the-layers-a-change-touches) lists.
- **`build-*`** fails on its image. `undefined: Foo` is a Go compile error, so fix the source. A wrong `COPY` path or Dockerfile syntax is a [container](/practices/containers) fix. A failed base image pull is usually transient. A `build-database` or `build-migrations` failure caused by the init SQL or a migration is a SQL fix, as [Migrations](/practices/migrations) describes.
- **`build-js`** fails on a TypeScript error after an API change, a missing export in `pkg/js/rest/src/index.ts` or an import broken by a rename.
- **`test-browser`** on a platform fails with `net::ERR_NETWORK_CHANGED` one or two seconds after a journey restarted a compose service. The restart gave the container a new host interface, so make that service join a holder's network instead of rerunning, as [Frontend tests](/practices/frontend-tests) describes.
- **`publish-docs`** can stall on GitHub Pages: `actions/deploy-pages` reports `updating_pages` for ten minutes, then `Timeout reached, aborting!`. A plain rerun then fails at once with `Multiple artifacts named "github-pages"`, because artifacts belong to the run, not the attempt. Delete them before each rerun:

  ```bash
  REPO=a-novel/service-json-keys
  RUN=1234567890
  gh api "repos/$REPO/actions/runs/$RUN/artifacts" \
    --jq '.artifacts[] | select(.name=="github-pages") | .id' |
    while read -r id; do
      gh api -X DELETE "repos/$REPO/actions/artifacts/$id"
    done
  gh run rerun "$RUN" --repo "$REPO" --failed
  ```

## Flakes and reruns

A job that depends on a cold start can fail before testing anything. These signatures, before any assertion ran, point at a flake:

- `connection refused`, `dial tcp`, `EOF` or `context deadline exceeded`;
- a sudden `502 Bad Gateway` or another transport error;
- a timeout on the first request only;
- outside services failing: Docker Hub `429` or `504`, a Sigstore `tlog` 404, or the Go module proxy dropping a download with `stream error … INTERNAL_ERROR`.

Rerun only the failed jobs, at most twice. The same symptom a third time is a real failure:

```bash
gh run rerun "$RUN" --failed
```

A rerun tests the commit its run started on. On a pull request, that is the merge commit GitHub built at the time, so a rerun never picks up a fix that landed on `master` since. Rebase and push instead, once `master`'s own post-merge jobs, such as a visual reference refresh, have finished.

## Labels that approve one head

Some labels waive a check, or spend resources, for one reviewed commit:

| Label                           | Approves                                                              |
| ------------------------------- | --------------------------------------------------------------------- |
| `allow-dependency-change`       | A person's dependency manifest change                                 |
| `allow-screenshot-change`       | Changed or removed screenshots, on a pull request into `master`       |
| `allow-incomplete-translations` | Translation gaps                                                      |
| `allow-translation-drift`       | Translation drift                                                     |
| `append-only-override`          | An edit to an existing migration or schema snapshot                   |
| `with-feature-env`              | Tagging the pull request's images `pr-<N>`, for a feature environment |
| `allow-resource-deletion`       | An infra change that deletes a resource                               |
| `allow-downtime`                | An infra change that needs a planned downtime                         |

A label approves the head it was added on. A push removes it, and a reviewer adds it again for the new head. `review-gate` counts a label only when a maintainer, an admin or the Agent App applied it last, and `generic-actions/privileged-labels.txt` in kit/workflows holds the list. `buf skip breaking` is the exception: it stays across pushes, and the approval of the head covers a later push.

## When master is red

A check failing only on `master` slipped past review. The CI channel on Fluxer posts it and pings the repository's role. Fix it in a pull request like any other change. Nobody pushes to `master`.

## Where CI talks to you

CI posts to Fluxer rather than to your GitHub notifications:

- **The reviews channel** of each repository follows people's pull requests. A review request pings its reviewers, a review or a drop from the merge queue pings the author, and a merge posts without a ping. Drafts post nothing. A post asking for a review ends with the command that requests yours, and with the `approve-pr` dispatch that an admin who opened the pull request runs instead.
- **The CI channel** posts a failed `main` or `release` run on a default branch, and the run that turns it green again. Once a day, it also posts each distinct warning that the organization's default-branch runs raised, one line per warning. A pull request run's warnings stay on the pull request.
- **The dependencies channel** follows the bots' pull requests, as [Dependency updates](/process/dependency-updates) describes.

An expected warning gets an ignore rule in the organization's `.github` repository, in `notify-warnings.yaml`: a `reason`, plus regular expressions for its `repo`, `job` or `message`. The digest run's summary counts what each rule hid. Delete a rule that keeps matching nothing.

## Set up CI in an empty repository

A service or a platform starts from its template, CI included. A repository of any other class starts empty: without CI, Renovate or the governance workflows. Give it all three in one pull request, copied from a repository of the same class, such as `kit/golib` for a library:

- `.github/workflows/main.yaml`, reduced to the jobs the new repository needs;
- the governance workflows: `approve-pr.yaml`, `auto-approve-dependabot.yaml`, `auto-assign-author.yaml`, `check-dependencies.yaml`, `gates.yaml`, `lock-closed.yaml`, `notify.yaml`, `notify-post.yaml`, `pr-relay.yaml`, `recover-prs.yaml` and `renovate.yaml`, plus `node-audit.yaml` with a pnpm workspace, and `release.yaml` and `hotfix.yaml` when it releases;
- `.github/CODEOWNERS`;
- `renovate.json`, extending its class preset as [the presets guide](https://github.com/a-novel-kit/workflows/blob/master/docs/renovate-presets.md) shows.

Pin every `a-novel-kit/workflows` reference, the preset's included, to the same release. When the repository releases, its organization's release App must be installed first, as [Create a repository](/sysadmins/create-repository#install-the-release-app) describes: the rulesets name it.

The repository has no ruleset yet, so this pull request merges without required checks. Within 10 minutes of the merge, the GitHub root's sweep reads the new `main.yaml` and gives the repository its rulesets, its environments and the governance keys its workflows name. Until then, every governance check fails on a missing key.

## Deep dive: lint fails only in CI

Two traps produce lint findings that exist only on the runner. Confirm the finding before editing anything, or you edit correct code or bury a `//nolint` in it.

**The binary differs.** `go tool -modfile=golangci-lint.mod golangci-lint` builds from the repository's module graph, while the action downloads a released binary built with another toolchain: same version, two builds. Run the release the job log names, from the module directory:

```bash
gh run view "$RUN" --repo "$REPO" --log | grep -i 'golangci-lint binary v'
V=2.15.0   # the version the log names
curl -sSL "https://github.com/golangci/golangci-lint/releases/download/v$V/golangci-lint-$V-linux-amd64.tar.gz" | tar xz
"./golangci-lint-$V-linux-amd64/golangci-lint" run --path-mode=abs
```

**The analyzer cache went stale.** The cache key, `golangci-lint.cache-Linux-<mod>-<n>-<hash>`, derives from the Go version and the modfiles, never from the source, while the results inside are stored per package. A pull request that edits a package re-analyzes it against stale facts about the others. That is how staticcheck forgets that `(*testing.T).Fatalf` never returns and flags every `if x == nil { t.Fatalf(...) }` as `SA5011`. `master` passes on the same key, since its packages were replayed, not checked again.

The signature is findings on lines the pull request never touched, in packages it merely brushed, that reproduce nowhere: warm cache, cold cache, released binary, same Go version. Compare the restored keys of the failing run and of the last green `master` run, then ask a maintainer to delete the cache, which every run of the repository shares. A rerun alone restores the same cache.

```bash
gh run view "$RUN" --repo "$REPO" --log | grep 'Restored cache'
gh cache list --repo "$REPO"
gh cache delete <id> --repo "$REPO"
```

## Deep dive: stranded required checks

The merge box reads only the newest run of each workflow on a pull request's head. When that run was cancelled before it started, every required check shows as "Expected", waiting for a status, and the pull request stays `BLOCKED`. `gh pr checks` still counts the older green run and reports success, so nothing looks wrong, yet auto-merge never queues it.

The cause is runs on one head sharing a concurrency group. A pull request fires one event per label, and a bot adds labels right after opening one, so several runs start within seconds, and GitHub can admit them to the group out of order. The services', platforms' and infra's `main.yaml` give each label event's run a group of its own for that reason. A repository whose `gates.yaml` still cancels runs in progress strands its `evaluate` job the same way.

Confirm it on the head commit. A newest run that is `cancelled` with no jobs is stranded:

```bash
HEAD_SHA=0123abc
gh run list --repo "$REPO" --commit "$HEAD_SHA" --workflow main.yaml \
  --json databaseId,conclusion --jq 'max_by(.databaseId)'
gh run view <id> --repo "$REPO" --json jobs --jq '.jobs | length'
gh run rerun <id> --repo "$REPO"
```

The new attempt runs every job, and auto-merge queues the pull request once they pass.
