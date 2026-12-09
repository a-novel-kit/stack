# Reviews

A pull request, like a planning issue, is a conversation rather than a checklist. Reviewers, people and bots alike, can be right, wrong, unclear or missing context, so both sides answer on the thread where the other can push back. Silently overriding a valid concern erodes trust, and blindly applying a wrong suggestion ships a regression. A pull request merges with no open thread.

## Review a pull request

Any member can review, but only an approval from a maintainer or an admin counts for the merge, as [Roles and access](/process/roles) explains. The `require-approval` ruleset wants that approval after the last push, and a push dismisses earlier ones.

- **Read past the hunks.** Check the paths the diff affects outside its lines too: callers, reusable workflows and the repositories that consume the change.
- **Verify each finding** with the code, a live call or a test run before posting it.
- **Post one review**, with an inline comment per finding, anchored where the fix belongs and stating the fix. A top-level comment that names `file:line` is not a review: it has no thread to answer in or resolve. Put a finding that has no line in the diff, such as a file the pull request does not touch or a consequence in another repository, in the review's body, as a permalink at the head commit.
- **Request changes** when a finding blocks the merge, and comment otherwise. GitHub refuses a change request on your own pull request, so comment there and state the verdict in the body.
- **Review new pushes in a new review**, and answer existing threads in place.

## Answer feedback

Read each unresolved thread in full, with the code it points at, and place it in one bucket:

| Bucket                    | When                                                                                                            |
| ------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **Accept**                | The comment is right, and a straightforward change does what it asks.                                           |
| **Accept with deviation** | The concern is valid, but the suggestion is wrong, partial or better served another way.                        |
| **Decline**               | The comment misreads the change, contradicts a documented practice, reopens a security hole or is out of scope. |
| **Unsure**                | You cannot place it in the other three.                                                                         |

Two rules carry the loop:

1. **A clear-cut thread gets a reply and a resolve, together.** Once you pushed the fix or declined with a reason, the thread is settled: reply, then resolve it at once. A "Fixed in `<sha>`" reply left open makes the reviewer reread finished work. An open thread always means a decision is still pending, and the reviewer can reopen it with new information.
2. **An unclear thread gets a specific question, and stays open.** Quote the part you are unsure about and lay out the readings you see. Silence is the worst answer, and acting on half an understanding the second worst.

Each bucket answers in its own way:

- **Accept:** push the fix, reply `Fixed in <short-sha>.`, with one sentence on anything non-obvious, and resolve.
- **Accept with deviation:** push the fix, then reply with the deviation before resolving: "Took the core suggestion but scoped it to X instead of Y, since Y would also touch the Z layer." Leave a large deviation open with an explicit "OK with this approach?".
- **Decline:** reply with a one-sentence reason, a link to the practice or source behind it, and an invitation to push back, then resolve. A comment asking to expose what is hidden for security, such as error strings on an unauthenticated endpoint, is a decline, not a discussion. Feature work outside the pull request's scope gets "declined here, filed as a follow-up".
- **Unsure:** ask, and wait for the answer before acting. A comment that assumes context you lack, has two readings leading to different fixes, or just says "this won't work" lands here.

Write replies dense with reasons and free of filler. Lead with the reason, cite the evidence (a commit, a page, a measured fact) and stop.

## Bot reviewers

Copilot and similar bots never answer a reply, and they miss context routinely. Weigh their comments as carefully as a person's, and write your reply for the person who reads the thread later.

A bot repeating a claim across several comments is one opinion, not several. Bots err most confidently about outside systems: endpoint paths, header names, status codes, protocol details. Check the claim once against its authoritative source, such as the official documentation, the specification or one API call, and cite it in your reply.

## Commits for a review round

Answer a round of review with one commit holding all its fixes, typed by its main change: `test(<scope>)` when the reviewer asked for a test, `docs(<scope>)` for a clarification, `fix(<scope>)` for a real bug, `refactor(<scope>)` for a rename or a reshape. Give it no body, since the threads already record the review.

Never amend or rewrite a pushed commit to answer a review: the review's comments point at the commit it read. A rebase you need follows [Git](/process/git#keeping-a-branch-current).

When a failing check and a reviewer point at the same problem, fix it once and answer the thread with that fix.

## Re-request a review

Ask the reviewer to look again once every fix is pushed, CI is green and every decline is posted, so the reviewer has the whole answer in one pass. Asking earlier spends their attention on a moving target.

## Open a thread yourself

Start a thread when a fix surfaces an adjacent concern, when a decision in the pull request is not obvious and the commit cannot carry it, or when an assumption needs the reviewer's confirmation before another round. Anchor it to the line it concerns, in a review, or post it as a top-level comment for a cross-cutting point.

## Issue discussions

A planning issue runs the same conversation in a flat comment stream, with no threads to resolve.

- **The body holds the plan, and the comments hold the discussion.** Fold each settled decision into the body, so the body stays the current plan.
- **Ask one question per comment, with your recommendation.** Proposing beats asking.
- **An answered comment stays.** Post a follow-up as a new comment, so each reply keeps the context it answered. Replace a comment in place only while nobody has answered any part of it.
- **Close an issue as `completed` or `not planned`.** A Task closes by itself when the pull request that names it in `Closes` merges.

```bash
ISSUE_REPO=a-novel/.github
gh issue close 412 --repo "$ISSUE_REPO" --reason "not planned"
```

Automated notes, such as the replies of an [agent you work with](/ai/), post as the organization's bot, as [Comment as the bot](/cli/bot-comments) describes.
