# Configure repositories

Repository settings are code. The [GitHub root](https://github.com/a-novel/infra/tree/master/environments/production/github) in a-novel/infra holds every repository of both organizations, with its settings, team access, labels, rulesets, environments and secret access. Its next apply reverts a manual change, so change settings through it.

## Change a setting

Edit the repository's entry under `repositories` in `environments/production/github/terraform.tfvars`, or its class in `main.tf` to change every repository of that class. Open a pull request: its `plan-github` check shows the change, and the merge's deploy applies it.

Every class merges by squash only, through auto-merge, deletes a branch once its pull request merges and offers to update a branch. Services and platforms add GitHub Pages and start from a template. The libraries and kit/workflows add Dependabot's security updates. Infra keeps its rulesets' bypass to admins, since its merges deploy production.

## Follow the code

Required checks, environments and secret access follow each repository's workflows on its default branch, so nothing needs running. Within 10 minutes of a merge that changes them, the root's sweep applies the new set, as infra's [Repository config](https://github.com/a-novel/infra/blob/master/docs/architecture.md#repository-config) describes. A repository joins the sweep once its default branch holds `.github/workflows/main.yaml`.

## Rulesets

Each repository carries these rulesets, all active:

| Ruleset            | Covers                                          | Enforces                                                                                         | Bypass                                        |
| ------------------ | ----------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| `master`           | The default branch                              | Signed commits, required checks, the merge queue; no force push or deletion                      | Admins, the release App                       |
| `commit-messages`  | Every branch but the merge queue's              | A Conventional Commits subject on every pushed commit                                            | Dependabot, where it runs                     |
| `require-approval` | The default branch                              | One approval after the last push, every thread resolved, squash only; a push dismisses approvals | Admins, the Dependencies App, the release App |
| `release-lines`    | `release/**` and the next major's `v<N>` branch | Signed commits, required checks, a pull request; only bypass actors create one                   | Admins, the release App                       |
| `retired-lines`    | The `v<N>` branches of past majors              | Frozen: only bypass actors create, update or delete one                                          | Admins                                        |
| `tags`             | Every tag                                       | Only bypass actors create, move or delete a tag                                                  | Admins, the release App                       |

`release-lines` and `tags` exist in a repository that releases. `retired-lines` exists once the default branch's root `package.json` reaches major 1. The merge queue squashes, builds up to five entries at once, merges a group only when all of it is green, and drops an entry whose checks do not report within 15 minutes. The `commit-messages` subject pattern accepts the types `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style` and `test`, as [Git](/process/git) describes. Commit metadata rules need GitHub Enterprise.

Admins are the organization's admins and each repository's Admin role. The bots bypass `master`, `tags` and `release-lines` at any time, and the other rulesets only through a pull request. Two GitHub constraints shape the lists:

- **A merge queue commit matches no bypass actor.** The queue writes it, not a person or an App, so every pull request into a protected branch satisfies the rules itself, a bot's included.
- **A bypass actor must be part of the repository.** GitHub refuses Dependabot with HTTP 422, "Actor Dependabot integration must be part of the ruleset source or owner organization", on a repository it never ran in, so only classes with Dependabot's security updates list it. The release App is installed on selected repositories, and a repository whose workflows name the `release` environment lists it, so a new releasing repository joins the App's installation first, as [Create a repository](./create-repository#install-the-release-app) describes.

A ruleset made by hand in the browser is pruned by the next pull request carrying `allow-resource-deletion`.

## Required checks

The `master` and `release-lines` rulesets require:

- `merge-gate`, `epic-freeze` and `review-gate`, which the Agent App posts, and `check-dependencies`, which Actions posts;
- every job of the default branch's `.github/workflows/main.yaml`, by its `name` or else its ID, except the jobs whose ID starts with `report-`, the jobs whose `if:` limits them to `master`, and the jobs whose `if:` limits them to tags.

A job that never runs on a pull request cannot gate one, hence the exceptions. Coverage gates nothing: no ruleset requires a Codecov status.

- **Adding a job** adds its check once the change reaches the default branch and the sweep reads it. It gates nothing on its own pull request.
- **Renaming or removing a job** leaves its old context required, and the pull request making the change never reports it. Review the change, merge it past the stale context as an admin, and the next sweep requires the new set.
- **A backport** runs the checks of its line's own workflow files. A check added after the line's tag never reports there, so an admin merges past it.

## Environments

The root creates each environment a repository's workflows name:

| Environment  | Holds                                                                                   | Reviewers                                      |
| ------------ | --------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `governance` | The Agent and Dependencies Apps' private keys and `BWS_READ_TOKEN`, from Secret Manager | None                                           |
| `release`    | The release App's key                                                                   | The admin team or the class's `owners-<class>` |
| `sourcemaps` | A platform's source-map upload key, set by hand                                         | None                                           |
| `plan`       | A pull request's jobs that read production                                              | Admins, owners or the class's maintainers      |

Every environment but `plan` opens only on the default branch and, in a repository that releases, on `release/v*`, the next major's `v<N>` branch and `v*` tags: the refs the rulesets limit who creates. A feature branch's job naming one is refused before its first step, so a branch that brings back an old workflow reads no key. `plan` opens on any branch, since its reviewers are its gate. Self-review is allowed, so the person who dispatched a release, or opened the pull request, may approve it, and no bot can.

## Scoped secret access

Most organization secrets are visible to every repository. A scoped secret, such as `CODECOV_TOKEN` or `TOKEN_EXPIRY_ADMIN`, is granted only to the repositories whose default-branch workflows name it. The `scoped_secrets` list of each organization in `terraform.tfvars` names them, and the sweep keeps each grant in step.

To scope a secret, switch it to selected repositories by hand first: in the organization's **Settings → Secrets and variables → Actions**, edit the secret and set its repository access to **Selected repositories**. Then add it to `scoped_secrets` in a pull request. The grant of a secret still visible to all repositories fails with HTTP 409.

A pull request that adds a `secrets.<name>` reference reads the scoped secret empty: the grant follows only once the workflow reaches the default branch.

## Actions settings

The root also holds the organizations' Actions security settings:

- **The workflow token is read-only** and never approves a pull request.
- **An outside contributor's fork run waits for a maintainer's approval**, every time.
- **`sha_pinning_required` stays off.** It would also check the nested kit/workflows references, which stay on release tags. zizmor's `unpinned-uses` audit enforces the commit pins instead, as [Workflows](/practices/workflows) describes.
- **GitHub Code Quality and CodeQL's default setup stay off.** Code Quality bills per active committer and per AI credit on every default-branch push, and the Enterprise subscription is the only spend. `scan-secrets`, `lint-workflows` and the services' `lint-semgrep` do the static analysis. A repository that no semgrep ruleset fits carries no `lint-semgrep` job.

The root does not manage one setting. From November 2, 2026, GitHub blocks `pull_request_target`, which the gates use, on a public repository that no Actions event policy covers. Each organization holds one policy, `allow-all-events`, which targets every repository and allows every event. An event policy is an allowlist, so never narrow it to the events in use: the next new trigger would stay blocked. When it is lost, an org admin recreates it through `POST /orgs/{org}/actions/policies`.

## Pull requests and conversations

Pull requests are for collaborators: every class limits them to collaborators, and outsiders use issues and discussions. GitHub Apps count as collaborators, so Renovate and the bots still open pull requests.

`lock-closed.yaml` locks a conversation once its issue or pull request closes, and unlocks it on reopen. An open conversation stays unlocked, since a locked one refuses an App's review with `Issue is locked` and would block the approval bot. An outsider's comment on an open conversation is moderated by hand, and a bot that must comment on a closed conversation reopens it first.

Each tier holds its role through a `<tier>-<class>` team the root grants, as [Roles and access](/process/roles) lists. Every tier team also holds Write on its organization's bot-comment dispatcher, so every member can post bot comments. That opens the dispatcher's branches, issues and other workflows to every member too, which is settled: the gates hold there as everywhere.
