---
name: monitor-ci
description: >
  Observe GitHub Actions, diagnose failing checks, fix scoped defects, and retry confirmed flakes
  within budget. Load after pushes, when investigating or waiting on CI, or to sweep dependency PRs.
---

# Monitor CI

This skill runs an agent's CI loop, **observe → classify → fix → re-push → re-observe**, with a
retry budget; when the budget runs out, stop and escalate. What each job checks, how its failures
read and how dependency pull requests move live in the developer guide.

## Read first

| When you                                           | Read                                                                                                  |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Read a run's state or its failed steps             | [CI checks: read a run](../../../docs/process/ci.md#read-a-run)                                       |
| Interpret an unfamiliar service job                | [CI checks: service job map](../../../docs/process/ci.md#service-job-map)                             |
| Classify and fix a failure                         | [CI checks: failure classes](../../../docs/process/ci.md#failure-classes)                             |
| Suspect a flake or rerun a job                     | [CI checks: flakes and reruns](../../../docs/process/ci.md#flakes-and-reruns)                         |
| Meet a lint finding that does not reproduce        | [CI checks: lint fails only in CI](../../../docs/process/ci.md#deep-dive-lint-fails-only-in-ci)       |
| See a green PR `BLOCKED` on "Expected" checks      | [CI checks: stranded required checks](../../../docs/process/ci.md#deep-dive-stranded-required-checks) |
| Meet a check a label waives                        | [CI checks: labels that approve one head](../../../docs/process/ci.md#labels-that-approve-one-head)   |
| Find `master` red                                  | [CI checks: when master is red](../../../docs/process/ci.md#when-master-is-red)                       |
| Sweep, unstick or land Renovate and Dependabot PRs | [Dependency updates](../../../docs/process/dependency-updates.md)                                     |
| Review your diff before pushing                    | [Pull requests: before you open](../../../docs/process/pull-requests.md#before-you-open)              |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Choose the next action

Load [develop-feature](../develop-feature/SKILL.md) for stage timing. CI validates both draft and
ready PRs; green checks alone do not approve issue scope or finish testing and cleanup. Preserve
existing checks, diagnose failures, and defer new broad coverage until scope approval. While CI runs,
use `resolve-pr-feedback` to check linked issue discussions and PR feedback together. This skill
owns observation, diagnosis, and retries; the development skill owns readiness.

1. Identify the current branch or PR commit and its actual checks, with `gh pr checks --watch=false`
   when a PR exists, otherwise `gh run list --branch <branch> --limit 1`.
2. If checks are pending, start the background watch below and inspect available feedback while it
   runs.
3. For a failure, read only the failed steps, then the matching failure class, before choosing a fix
   or a retry. Never read a full run log unfiltered, and never fetch logs for passing jobs.
4. Re-run the affected verification, preserve history, and observe the new commit. Stop at green
   or the escalation conditions below; green CI does not authorize a merge.

## Wait in one background watch

Wait with one command that ends when the checks do, started with the Bash tool's
`run_in_background=true`:

```bash
timeout 40m gh pr checks <pr> --repo <org>/<repo> --required --watch --interval 10
# No PR yet: watch the run itself
timeout 40m gh run watch <run-id> --repo <org>/<repo> --exit-status
```

Its exit resumes you, so no model turn runs until there is a result to read. Polling inside that
one command costs nothing; polling from the model re-reads the whole conversation at every check.
So never sleep and re-check across turns, never wait in the foreground, and never hand-write a
loop with a fixed number of rounds.

- Watch only the required checks, to the end. `review-gate` fails until a reviewer approves, so
  `--fail-fast` would stop at the first poll, and the full list lets you fix every failure in one
  round. Pipe nothing after the watch, so its exit status stays its own.
- Set the `timeout` to about twice the repository's usual run. When it fires, read
  `gh pr checks` once: a check still pending after the others completed is stuck, so report it
  rather than wait on it.
- A merged or closed PR ends the wait: stop the watch and report the result.
- While it runs, do the next work: the PR body, issue and PR feedback with `resolve-pr-feedback`,
  the next branch or follow-up of the task. End the turn once nothing else is left.

Review your own diff once per branch before the first push, and after a fix commit only the new
diff. Fix a clear defect before the push. Surface something arguable, a design trade-off or a
deferred concern, in the final CI report rather than rewriting it silently.

## Fix and re-push

1. Re-run the relevant local check to confirm green. Never push a fix without local verification:
   CI confirms the fix; it is not the test runner.
2. Create a new fix commit per `git-conventions`, never an amend on the pushed branch.
3. Push, then return to the watch.

## Retry budget and escalation

**Retry budget**: at most **3 fix attempts for the same root cause**, then stop and escalate to
the user. A test still failing after two real fixes means the diagnosis is wrong, and more
guesses waste time.

**Flake retry budget**: at most **2 reruns via `gh run rerun --failed`** for the same
suspected-flaky job before treating it as real.

**Escalate immediately (do not spend retry budget) when:**

- The failure involves a secret or credential (never debug secrets autonomously).
- The workflow file itself fails to parse: check with the user before editing workflow files.
- The failure is on the master-only `publish-docs` job, which does not gate merges: surface it,
  but do not fix it unless asked.
- The failure is on `report-codecov`: surface it; investigate only if the user asks, or if it
  reproduces across consecutive runs.
- CI fails _only on master_ after a merge: surface it immediately, never push an autonomous fix to
  master.
- The fix would edit files outside the current branch's scope: stop and ask.
- Evicting an Actions cache is the fix: it affects every run on the repository, so ask first.

**What escalation looks like**: surface (a) the failing jobs, (b) the root-cause hypothesis, (c)
what has been tried, (d) why further attempts are not confidence-building.

## When CI is green

- Push to a feature branch without a PR: hand off to `open-pull-request` if the user wants one
  opened.
- Push to an open PR: surface the all-green state and stop. Merging is a developer decision unless
  explicitly delegated.

This report completes the CI hand-off `open-pull-request` requires. A PR may still await scope
approval, full relevant coverage, or cleanup under `develop-feature`; report those remaining steps
accurately, with any unresolved finding from the self-review.

## Dependency sweeps

- **Act only where the operator may.** The sweep acts in repositories where the operator holds
  Write, and approves only where they are a maintainer or an admin
  ([check-access](../check-access/SKILL.md)). Report every other PR with what it needs and who holds
  it.
- **Query each organization once per cycle** with GraphQL `search`, reading `mergeStateStatus`,
  `reviewDecision`, `isInMergeQueue`, `autoMergeRequest`, `locked` and the head commit's
  `statusCheckRollup`, and the timeline's `RemovedFromMergeQueueEvent.reason`. A personal token's
  5,000 calls an hour are shared by every session on the account, so poll at most every two
  minutes, and never loop REST calls over every repository. The Fluxer dependencies feed's recent
  posts are a cheaper starting point.
- **Gauge CI load** from runs created in the last few hours: `a-novel/.github` holds a run queued
  since 2026-08-19 that never starts.
- **Wait for a bump to land on its state**, in one background command, and classify the PR if it
  times out:

  ```bash
  timeout 60m sh -c 'until [ "$(gh pr view <n> --repo <r> --json state --jq .state)" = MERGED ]; do sleep 120; done'
  ```

- **Stop a background task with `TaskStop`**, or a `[b]racket` pattern, never a bare `pkill -f`,
  which matches the calling shell.

## Safety rules

- **Never push directly to `master` or `main`**, even for a trivial CI fix. All fixes go via the PR
  branch.
- **Never `gh workflow run` or `gh run cancel`** without explicit user permission: those affect
  shared CI state. A dependency sweep the user asked for, or a release you bring through Renovate
  under `manage-versions`, covers the Renovate dispatches it needs.
- **Never skip pre-commit hooks** (`--no-verify`) to make CI pass.
- **Never `gh pr merge`**, and never arm auto-merge, unless the user explicitly says to merge. A
  dependency sweep the user asked for covers requeueing a bot PR the queue dropped.
- **Never edit `.github/workflows/*.yaml` to silence a failure**: a genuinely obsolete check is a
  separate conversation with the user.
- **Never autonomously re-run a failing job more than twice.**
