---
name: open-pull-request
description: >
  Publish branches and create or update PRs with correct bases, metadata, readiness, and handoff.
  Load when shipping changes; use monitor-ci through the checks' conclusion.
---

# Open Pull Request

This skill carries an agent's branch from a local draft to an open pull request and hands it to
`monitor-ci`. The pull request contract itself, its title, body, tracking links, readiness and
merge, lives in the developer guide.

## Read first

| When you                                                          | Read                                                                                                                                                                                                                                 |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Run the pre-push checks                                           | [Pull requests: before you open](../../../docs/process/pull-requests.md#before-you-open), [Test and build](../../../docs/cli/test-build.md#before-you-push), [CI: lint-semgrep](../../../docs/process/ci.md#lint-semgrep) (services) |
| Choose between draft and ready                                    | [Pull requests: draft or ready](../../../docs/process/pull-requests.md#draft-or-ready)                                                                                                                                               |
| Write the title and body                                          | [Pull requests: title and body](../../../docs/process/pull-requests.md#title-and-body)                                                                                                                                               |
| Set the milestone and the Tracking section                        | [Pull requests: link the planning issues](../../../docs/process/pull-requests.md#link-the-planning-issues)                                                                                                                           |
| Leave assignees, reviewers, labels and projects alone             | [Pull requests: metadata left to automation](../../../docs/process/pull-requests.md#metadata-left-to-automation)                                                                                                                     |
| Open a pull request on another branch, or after its parent merged | [Pull requests: stacked pull requests](../../../docs/process/pull-requests.md#stacked-pull-requests)                                                                                                                                 |
| Edit an open pull request                                         | [Pull requests: update a pull request](../../../docs/process/pull-requests.md#update-a-pull-request)                                                                                                                                 |
| Hand over an admin's own pull request for approval                | [Pull requests: merge](../../../docs/process/pull-requests.md#merge)                                                                                                                                                                 |
| Push, rebase or force-push                                        | [Git: keeping a branch current](../../../docs/process/git.md#keeping-a-branch-current)                                                                                                                                               |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Publication gates

Load [develop-feature](../develop-feature/SKILL.md) before publishing. Keep an exploratory draft
local until direction agreement, unless publication was explicitly requested. After agreement,
feature-branch pushes and PRs within scope need no repeated permission. Clear, simple tasks may
take the shorter path defined there. That freedom stops at the `a-novel` and `a-novel-kit`
organizations: never open a PR or an issue on another repository
([working principles](../../../AGENTS.md)). Never push to `master`/`main` without explicit consent
(`git-conventions`). Do not merge: merges are a developer decision unless explicitly delegated.

- **Inspect the existing branch and PR first** with `gh pr view --json number,state,url`. Update an
  open PR rather than recreating it. A `CLOSED` or `MERGED` PR means the branch was reused: surface
  it before doing anything else.
- **Stage the checks.** Opening for review takes the focused checks of the changed path; describe the
  regression coverage deferred until issue scope approval. Before merge, after scope approval, run the
  full relevant suite, including affected Playwright tests and reviewed screenshot comparisons. Never
  disable CI or weaken existing assertions to publish. Fix failures within scope and disclose any
  verification blocker.
- **Surface uncommitted changes** to the developer instead of pushing around them: a push needs an
  empty `git status --porcelain`.
- **Fix a malformed commit before the first push.** Fold it into the one commit the branch carries;
  ask the developer before rewriting any earlier history.
- **Honor every active layer skill's review-artifact gate** before opening a ready PR. `write-frontend`
  requires a locally running, freshly inspected Storybook with direct story links for the completion
  report, and screenshots of the changed screens in the conversation. A screenshot, static build,
  stale URL, or Storybook root link does not satisfy a direct rendered-UI review route.
- **Push over the shared GitHub connection**, opened first as
  [git-conventions](../git-conventions/SKILL.md#reuse-the-github-ssh-connection) shows.

## Author the PR

- **The operator authors every PR.** `gh pr create|edit|ready|merge|close` run with the operator's
  user token, so `auto-assign-author` and `CODEOWNERS` routing work. No bot path exists:
  `a-novel core bot-comment` only posts comments. When one of these calls fails on auth or
  permission, surface it; there is no fallback.
- **Pass the body through a HEREDOC**, then read it back with `gh pr view <n> --json body --jq .body`
  and check that headings, lists and line breaks render. Literal `\n` text is a quoting defect: fix it
  before handoff.
- **Read the milestone back** with `gh pr view <n> --json milestone`, since GitHub silently drops one
  set without Write.
- **Keep local review links out of the PR.** A localhost Storybook route goes in the completion
  report, beside the PR URL that `gh pr create` prints and the linked issue URLs.
- **Recheck the draft reason after every push to a draft PR.** When anyone other than you should
  look at it, run `gh pr ready` in the same turn and list in the body what still gates the merge.
  Never ask for a review of a draft, and never end a turn with reviewable work in one.

## Hand off to monitor-ci (mandatory, gates task completion)

Opening the PR does not finish the task. Invoke `monitor-ci` and follow it to a terminal state. The
task is complete only once you have reported one of:

- **CI green:** every gating check `completed` + `success`, reported to the user;
- **A blocked or escalated state:** `monitor-ci`'s retry budget exhausted or an escalate condition
  hit, with the failing jobs, the root-cause hypothesis and what was tried.

Start `monitor-ci`'s background watch and keep working while it runs. Once only its result is left,
you may end the turn: the watch's exit resumes you, and you report then. While CI runs, inspect the
linked issue discussions and PR feedback with `resolve-pr-feedback`, and prepare the task's next
step. Green CI does not approve a PR's scope or complete the task. If no checks apply or are
configured, report that accurately.

Before a final code or issue handoff, read [the session recap contract](references/handoff.md).
Include every outstanding session item and, when the operator is an admin of the repository, each
PR's admin-only approval command after review.
