# Issue discussions

Read this reference when routed here by [resolve-pr-feedback](../SKILL.md). Its rules apply to the selected work.

## Issue discussions (planning & triage)

A planning issue runs the same conversation as a pull request, in a flat comment stream, as
[Reviews: issue discussions](../../../../docs/process/reviews.md#issue-discussions) describes. The
survey-then-act shape and the thread classification carry over. This reference holds the agent's
mechanics.

- **Every comment goes through the bot**: `a-novel core bot-comment <org> <repo> <issue-number> --body`,
  with no `--reply-to`, since issues and PRs share one number sequence and one dispatcher. Reads
  still use plain `gh`. Nothing resolves and nobody is re-requested on an issue.
- **Survey with the issue endpoints:**

  ```bash
  gh issue view <n> --repo <org>/<repo> \
    --json number,state,title,labels,assignees,body,comments
  gh api repos/<org>/<repo>/issues/<n>/comments   # the full comment stream
  ```

- **Fold a settled decision into the body as the operator**, with
  `gh issue edit <n> --repo <org>/<repo> --body-file <file>`: the bot can comment but cannot edit a
  body. A one-line bot comment may then note the decision.
- **Post each open question as its own bot comment**, with your recommendation (the `plan-feature`
  posture: propose, don't just ask). Wait for the human's reply, classify it, then fold accepted
  decisions into the body, keep discussing the unsure ones, and push back once, with a reason, where
  you disagree.
- **Check for a reply before deleting a comment**, with any `gh api -X DELETE .../issues/comments/<id>`.
  Permission to replace a comment is granted against its unanswered state and does not carry
  forward past the first answer.
