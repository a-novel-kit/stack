---
name: resolve-pr-feedback
description: >
  Review PRs and post the review on GitHub; inspect PR status and linked issues, evaluate review
  feedback, reply, resolve settled threads, and request re-review. Load to review a PR, for PR
  status checks, before reading a new review, or for issue discussions.
---

# Resolve PR Feedback

This skill runs an agent's side of a review conversation, on a pull request or a planning issue:
the survey, the review it posts, and the replies, resolutions and re-requests that close the loop.
How a review conversation works lives in the developer guide.

## Read first

| When you                             | Read                                                                                               |
| ------------------------------------ | -------------------------------------------------------------------------------------------------- |
| Review someone's pull request        | [Reviews: review a pull request](../../../docs/process/reviews.md#review-a-pull-request)           |
| Classify and answer review threads   | [Reviews: answer feedback](../../../docs/process/reviews.md#answer-feedback)                       |
| Weigh a bot's comment                | [Reviews: bot reviewers](../../../docs/process/reviews.md#bot-reviewers)                           |
| Commit a round of fixes              | [Reviews: commits for a review round](../../../docs/process/reviews.md#commits-for-a-review-round) |
| Re-request a review                  | [Reviews: re-request a review](../../../docs/process/reviews.md#re-request-a-review)               |
| Open a thread yourself               | [Reviews: open a thread yourself](../../../docs/process/reviews.md#open-a-thread-yourself)         |
| Discuss under a planning issue       | [Reviews: issue discussions](../../../docs/process/reviews.md#issue-discussions)                   |
| Post a comment or a reply as the bot | [Comment as the bot](../../../docs/cli/bot-comments.md)                                            |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Choose the review path

Load [develop-feature](../develop-feature/SKILL.md) to determine whether this work is in issue/draft
review or final verification. During active development, survey linked issues and PRs together when
resuming, after meaningful revisions or pushes, during CI waits, and before stage transitions or
handoff. Keep decisions needing expertise the developer lacks open on the relevant issue, with a
recommendation and their impact on scope; do not mistake an unanswered discussion for approval.

Read this skill before reading review comments, even when a proposed fix looks obvious.

- **Reviewing a PR:** read [reviewing a pull request](references/review.md). The request authorizes
  posting it as one GitHub review with inline comments; post it without asking.
- **PR status:** read [the survey procedure](references/survey.md) first. Status-only work ends after
  reporting evidence; it does not authorize edits or replies.
- **Addressing PR feedback:** survey, classify each thread on its own, then act. Before replying,
  resolving, or requesting re-review, read [closing the loop](references/close-loop.md).
- **Issue discussion:** read [issue discussions](references/issues.md). `plan-feature` owns changes
  to the planning issue body.

Reply and resolve remain one operation for settled PR threads. Use the authorized bot-comment path,
preserve unresolved decisions, and never infer permission to communicate from a status query.

## Act on the threads

- **Classify each thread independently**, never in bulk: read it in full with its prior replies and
  the code it points at. A comment that contradicts a documented practice or a skill's rule is a
  decline: the documentation is authoritative, not the comment.
- **Work the cheap replies first**, the declines and the questions, before the code changes, so the
  conversation moves while you fix.
- **Run the checks the current `develop-feature` stage calls for** before pushing a round of fixes:
  focused checks during issue or draft review, the full relevant coverage after scope approval.
  Never push a red tree.
- **When CI agrees with a reviewer**, fold the fix into the thread's answer rather than pushing twice.
  Hand isolated CI failures to `monitor-ci`.

## Agent pitfalls

- **Commenting as yourself.** Every PR or issue comment and thread reply goes through
  `a-novel core bot-comment`, so it attributes to `<app-slug>[bot]`. Bare `gh pr comment` or
  `gh api … comments` posts as your user account. The writes that are not comments run as the
  operator with plain `gh`: a review, a resolved thread, a re-request, an issue body edit and a
  minimized comment.
- **Replying with the wrong mode.** A top-level comment does not thread with an inline review
  comment: a thread reply passes `--reply-to <comment-id>`.
- **Posting a review as comments.** A review is one `POST …/pulls/<n>/reviews` carrying inline
  comments, never a top-level comment that links `file:line`, nor a series of comments.
- **Acting while unsure.** A specific question is the only correct first move. A best-guess fix
  explained afterwards on the thread wastes a round.

## Hand-offs

- **From `open-pull-request`:** once a PR is open and reviewers start commenting, work the feedback
  here.
- **With `plan-feature`:** it owns the planning-issue body; this skill owns the comment loop around
  it.
- **To `monitor-ci`:** failing checks that need flake-vs-real classification or a retry loop.
- **To `git-conventions`:** every review-driven commit.
- **To the layer skills:** `write-go`, `write-go-service` (or `write-go-kit`), `write-go-tests`,
  `write-openapi`, `write-js-package` and the others govern how a fix is written.
- **Close with the
  [session recap table](../open-pull-request/references/handoff.md#close-with-a-session-recap-table-and-approval-command)**
  after working a PR's feedback.
