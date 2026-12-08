# Dependency updates

Bots keep every dependency current, so nobody bumps a version by hand. Their pull requests carry their own approval and merge without a person when CI passes, the update has aged and, for a first-party version, a release built it. A maintainer steps in only when one is red, stuck or held for review. The shared policy lives in the Renovate presets of kit/workflows, which [the presets guide](https://github.com/a-novel-kit/workflows/blob/master/docs/renovate-presets.md) documents.

## Who opens them

- **Renovate** runs hourly in every repository through its `renovate.yaml`, as one GitHub App per organization: `anovelbot-dependencies` in `a-novel` and `anovelkitbot-dependencies` in `a-novel-kit`. Its branches start with `renovate/`.
- **The same App** opens two kinds of pull request of its own, on `chore/deps/` branches: the weekly apko lock refresh of a service's database image, which carries no label, and infra's release pins, which each service or platform release opens through infra's `pin-release.yaml`.
- **Dependabot** opens security updates in the libraries and kit/workflows, the classes that enable it.

Search by author, since `app/renovate` finds nothing:

```bash
gh search prs --owner a-novel --state open --author app/anovelbot-dependencies
gh search prs --owner a-novel-kit --state open \
  --author app/anovelkitbot-dependencies
gh search prs --owner a-novel-kit --state open --author app/dependabot
```

To run Renovate now instead of at the next hour, dispatch it in one repository:

```bash
gh workflow run renovate.yaml --repo a-novel/service-json-keys
```

A bot's pull request notifies nobody on GitHub: it has no assignee, and `CODEOWNERS` leaves dependency manifests and lockfiles unowned. The Fluxer dependencies channel posts each one that fails CI, and each one still green and out of the merge queue 2 hours after its last commit. When that one waits on a person's review, the repository's reviews channel gets it too, pinging the requested reviewers, or else the repository's role.

## How they merge on their own

Each repository's `auto-approve-dependabot.yaml` approves the bots' pull requests, and auto-merge queues them once green:

- **Renovate's own choice.** A `renovate/` pull request is approved only when Renovate itself put it on auto-merge. An update its preset sets to `automerge: false`, such as a major, waits for a maintainer or an admin. Whoever enables auto-merge first decides, so a person who takes a pull request off auto-merge holds it. The App's own `chore/deps/` and `backport/` pull requests need no such choice.
- **Release age.** The approval waits while Renovate's `renovate/stability-days` status is pending, and comes as soon as Renovate marks the update stable.
- **Release proof.** A first-party version, an `@a-novel` or `@a-novel-kit` package or a first-party image, is approved only with the proof that a release built it, as [Releases](/process/releases) describes. It skips the release age, since the proof makes waiting pointless.
- **Dependabot.** A Dependabot security pull request is gated, approved and queued once a CI run on it completes. A commit GitHub did not sign for the bot leaves it to a person.
- **Infra runs strict**, since a merge there deploys production. A bot's pull request merges on its own only as a release pin, as a refresh of `google-service-ranges.json` that matches Google's published ranges exactly, or as an update Renovate itself put on auto-merge whose every changed line moves a version, or a digest together with its version. A digest that moves alone marks a moved tag and waits for a maintainer. A pull request labeled `breaking-release` waits too, and so does anything else.

`recover-prs.yaml` catches two drops nobody would see. When the merge queue drops a pull request because its checks did not report in time, which measures runner capacity rather than the pull request, it arms auto-merge again, up to three times. When a merge leaves a dependency pull request conflicting, it dispatches Renovate to rebase it.

## Your own dependency changes

A person's change to a dependency manifest, `go.mod`, a tool's `.mod`, `go.work`, `package.json` or `pnpm-workspace.yaml`, is held by the required `check-dependencies` check until a reviewer adds the `allow-dependency-change` label. A lockfile alone passes, and so do the bots' pull requests. A release reaches its consumers through Renovate rather than a pin in a feature branch, as [Versions](/process/versions) explains. [Choosing dependencies](/practices/choosing-dependencies) covers adding a new one.

## When a pull request is stuck

You act on the repositories where you hold write access, and approve where you are a maintainer or an admin, as [Roles and access](/process/roles) lists. Read the pull request's timeline before acting: the merge queue records why it dropped one.

| Symptom                                                                                   | Cause                                                                               | Action                                                                                                                            |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| In the merge queue, auto-merge shown off                                                  | GitHub reports a queued pull request as not armed                                   | Wait: it is not stuck.                                                                                                            |
| Green, approved, not queued; last drop `checks_timed_out`                                 | The queue's checks did not report in time, usually busy runners                     | `recover-prs.yaml` arms it again, up to three times. By hand: `gh pr merge <n> --repo <r>`, with no method flag.                  |
| Green, approved, not queued; last drop `failed_checks`                                    | The merge group tests the pull request on the latest `master`, and failed there     | Read the failure with `gh run list --repo <r> --event merge_group`. Fix it on `master`, then queue it again.                      |
| Green, approved, not queued; the merge group reads `Screenshot changes require approval`  | Queued behind a pull request whose approved screenshot change covers that one alone | Queue a pull request with approved screenshots alone. Once `master`'s `visual-tests` run ends, rebase the other and queue it.     |
| Green, approved, armed, never queued; head commit `unsigned`                              | A bot built the commit with git, and `master` requires signed commits               | Fix the bot to commit through GitHub's API; its next run replaces the head.                                                       |
| Green, approved, armed, never queued; `BEHIND`                                            | Another merge landed before its checks finished                                     | `gh workflow run renovate.yaml --repo <r>` rebases it, and auto-merge queues it once green.                                       |
| Green, approved, armed, never queued; `BLOCKED`, required checks "Expected"               | The newest run on the head was cancelled before it started                          | Rerun it, as [stranded required checks](/process/ci#deep-dive-stranded-required-checks) shows.                                    |
| `DIRTY`                                                                                   | A sibling pull request on the same lines merged first                               | `recover-prs.yaml` dispatches Renovate. By hand: `gh workflow run renovate.yaml --repo <r>`.                                      |
| `auto-approve` failed with `Issue is locked`                                              | Someone locked the conversation while it was open                                   | Unlock it. `lock-closed.yaml` locks a conversation only once it closes.                                                           |
| Approval withheld, `renovate/stability-days` pending                                      | The update is younger than its release age                                          | Wait for Renovate to mark it stable.                                                                                              |
| Approval withheld, a first-party version has no release proof                             | No release built it, or its npm release predates attested publishing                | No Release from the release App means an incident: approve nothing and tell core. Otherwise a maintainer reviews and approves it. |
| Approval withheld, off auto-merge                                                         | Its preset sets `automerge: false`, or a person took it off                         | Review the update; a maintainer or an admin approves it.                                                                          |
| Off auto-merge though its preset arms it; Renovate logs `PR was merged previously`        | A pull request with the same title merged earlier                                   | Review it once; a maintainer or an admin approves it, then `gh pr merge <n> --repo <r>`.                                          |
| Infra release pin `DIRTY`                                                                 | A merge edited a line next to its pins                                              | The next push to `master` rebuilds it, or send its dispatch again, as infra's deployments runbook shows.                          |
| A release has no infra release pin                                                        | Its `deploy` job failed, or the release predates the job                            | Rerun the release's `deploy` job, or send the dispatch by hand.                                                                   |
| Red                                                                                       | See [When a bump is red](#when-a-bump-is-red)                                       | Fix it on `master`. Renovate's rebase carries the fix.                                                                            |
| Red and stale, every update pending its age, in a repository whose only JS update is pnpm | Renovate skips a branch while every update on it is pending                         | Close it with `--delete-branch`; a fresh one follows.                                                                             |

## When a bump is red

Fix a red bump on `master` when the fix suits both versions, and let Renovate's rebase carry it. When the new version needs a migration only it accepts, push only that migration to the bot's branch, right after Renovate's last rebase, and land it before the next one. That push withholds the automatic approval, and you cannot approve your own push, so another maintainer does.

These classes come back:

- **`generated-go` fails after a Go toolchain bump** with `export data version N is greater than maximum supported`. A tool's indirect `golang.org/x/tools` cannot read the new compiler output yet. The `golangci-lint` and `mockery` tool modules keep it current, as the presets guide explains.
- **One member of a lockstep group moved alone.** An age gate held its pair: the Playwright image ran ahead of npm `playwright`, and the browser jobs found no executable. Lockfile maintenance does the same to a ranged member beside exact siblings: `vitest: ^5.0.0` reached 5.0.5 beside `@vitest/browser-playwright` 5.0.3, and the browser jobs failed on `closeBrowserProvider is not a function`. Give the whole family one specifier form, all exact or all the same range.
- **`build-*` fails with `go.mod requires go >= X (running go Y; GOTOOLCHAIN=local)`.** A dependency raised the `go` directive before the toolchain update moved the images. Land the toolchain pull request first, and the other heals on its rebase.
- **`build-*` fails with `no match for platform in manifest`.** Docker Hub created the tag before its images, and Renovate bumped to it. Nothing in the repository fixes it: once `hub.docker.com/v2/repositories/library/<image>/tags/<tag>` lists `amd64`, dispatch `renovate.yaml` to rebase the pull request.
- **An outside service failed**, as [Flakes and reruns](/process/ci#flakes-and-reruns) lists. Rerun the failed jobs. In a merge group, the failure drops the pull request as `failed_checks`, which `recover-prs.yaml` leaves alone: `gh pr merge <n> --repo <r>` queues it again.

An infra release pin never needs `allow-downtime`: a new database image rolls by switchover.

## Land many without saturating CI

Each merge queue entry builds its own merge group, and a service pipeline runs about 30 jobs. Several entries across repositories can exceed the runners, time out together and lose the work. While CI is backlogged:

- keep one entry in the queue at a time, across the organization, and queue the next once it empties;
- never dispatch Renovate across every repository, since each run rebases every pull request behind `master` and reruns its CI.

A bump that another change waits for has landed when its state is `MERGED`, not when its checks finish. The merge group runs after them, and a `failed_checks` drop leaves the pull request open and green with nothing to queue it again.

## Verify what landed

A merged title proves nothing, since Renovate retitles a pull request whose branch it skipped.

- Grep `gh pr diff <n> --repo <r>` for the title's version on a `+` line.
- Check the head commit's statuses for a failed `renovate/artifacts`, which no ruleset requires.
- Check that the default branch's next `main` run is green, and for infra its `deploy` run too.
- After a kit/workflows release, expect one bump per repository, except kit/workflows itself, whose release stamps its own references.
