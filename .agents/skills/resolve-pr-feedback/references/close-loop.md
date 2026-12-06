# Reply, resolve, and re-request review

Read this reference when routed here by [resolve-pr-feedback](../SKILL.md). Its rules apply to the selected work.

What each kind of thread gets, and when a re-request is due, is in
[Reviews: answer feedback](../../../../docs/process/reviews.md#answer-feedback) and
[re-request a review](../../../../docs/process/reviews.md#re-request-a-review). This reference
holds the agent's mechanics.

Contents:

- [Reply as the bot](#reply-as-the-bot)
- [Resolve settled threads](#resolve-settled-threads)
- [Re-request review](#re-request-review)
- [Give the workspace back](#give-the-workspace-back)
- [Start your own thread](#start-your-own-thread)

## Reply as the bot

Post every reply **as the bot** with `a-novel core bot-comment --reply-to`, or `--batch` for several
threads, as [Comment as the bot](../../../../docs/cli/bot-comments.md) shows. The `<comment-id>` is
the REST review-comment id from the survey's inline listing, not the GraphQL thread node id.

The dispatch needs Write on the org's dispatcher repository: `a-novel/.github` for `a-novel`,
`a-novel-kit/stack` for `a-novel-kit`. Every tier team of the org holds it (see
[check-access](../../check-access/SKILL.md)). A refused dispatch means the developer belongs to no
team there: tell them so and stop. Posting with `gh` would sign the reply as them, so it is no
fallback.

> **`gh api …/pulls/<n>/comments/<id>/replies` is the trap.** It is the obvious REST call, it works,
> and it posts as the **human**. There is no capability gap driving you to it: `bot-comment`
> supports both `--reply-to` and `--batch` against exactly that endpoint. The damage is silent: the
> reply reads correctly and is signed by the wrong person.
>
> The narrow thing the bot genuinely **cannot** do is create a _review_ carrying **new**
> line-anchored comments: that needs `POST /pulls/{n}/reviews`, which the dispatcher does not
> implement, so a review runs as the operator under [reviewing a pull request](review.md). Replying
> into an **existing** thread is fully supported.

## Resolve settled threads

Resolving a thread is **not** a comment, so it always runs as you (operator user token, plain `gh`);
the bot can only post comments. Resolve with the thread node id from the survey:

```bash
gh api graphql -f query='
mutation($id:ID!) {
  resolveReviewThread(input:{threadId:$id}) {
    thread { id isResolved }
  }
}' -F id=<thread-node-id>
```

## Re-request review

Re-request only once the page's conditions hold, linked issue discussions have been checked for
scope changes, and the request fits the current `develop-feature` stage:

```bash
gh api repos/<owner>/<repo>/pulls/<number>/requested_reviewers \
  -X POST -F 'reviewers[]=<reviewer-login>'
```

`gh api` sends `-f` and `-F` values as scalar strings, so neither `-f reviewers='["alice"]'` nor
`-F reviewers='["alice"]'` produces a JSON array. Repeated `key[]=value` entries, one per element,
do.

## Give the workspace back

Approval is where a scratch stack's life ends. Once the reviewer has approved and no thread is
awaiting a change from you, prune the stack this work was done in, as
[workspace hygiene](../../git-conventions/references/workspace.md#when-you-are-done) describes. Only
prune a stack you allocated.

## Start your own thread

A top-level comment goes through `a-novel core bot-comment <org> <repo> <number> --body "..."`. A
_brand-new_ thread anchored to a code line is a review comment, which the bot cannot create: post it
in a review with your operator token, following [reviewing a pull request](review.md), and never
substitute a top-level comment that names the `file:line`.
