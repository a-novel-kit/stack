# Pull requests

A pull request carries one Task's change from a branch to `master`. Its title becomes the commit that lands, its body tells reviewers what the diff cannot, and its links let the board follow the Task. Open it ready as soon as someone else should look at it: approval, tests and cleanup gate the merge, not the ready flag.

## One Task, one branch, one pull request

A pull request implements one Task of the [board](/process/board), from one branch named as [Git](/process/git#branch-names) describes. Its base is `master`, or the parent branch of a [stacked pull request](#stacked-pull-requests). Work that needs an issue first gets it before the pull request, as [Design a change](/process/design) explains.

Pull requests are for collaborators. Someone outside the organizations opens an issue or a discussion instead.

## Before you open

1. **Check you are on a feature branch with a clean tree.** `git branch --show-current` prints its name, never `master`, and `git status --porcelain` prints nothing: uncommitted work means the branch is not ready.
2. **Check every commit subject** against [Conventional Commits](/process/git#commit-messages). The branch holds [one commit](/process/git#one-commit-per-pull-request) before its first push:

   ```bash
   BASE=origin/master
   git log "$BASE..HEAD" --format=%s
   ```

3. **Run the checks CI runs** on the path you changed, as [Test and build](/cli/test-build) and the repository's `CONTRIBUTING.md` list. A service also runs [lint-semgrep](/process/ci#lint-semgrep) locally. Before review, focused checks are enough. The full relevant suite runs once the issue's scope is approved.
4. **Regenerate** when the branch touches a `.proto` file or a mocked interface, and commit the output with the change. `git status --porcelain` stays empty after this:

   ```bash
   pnpm generate:go
   git status --porcelain
   ```

5. **Read your own diff** before pushing, since a defect found after the push costs a CI round:

   ```bash
   git diff origin/master...HEAD
   ```

   Look for leftover debug output, commented-out code, unresolved TODOs, missing coverage of important behavior, error paths that report nothing, naming or layering that drifts from its [practice page](/practices/), and anything the description will claim that the diff does not do.

Push with an upstream the first time, so a later `git push` needs no argument:

```bash
git push -u origin "$(git branch --show-current)"
```

## Draft or ready

The status tells others whether the pull request deserves their attention:

- **Ready for review** means anyone other than you may look at it now, for feedback, an audit or an approval.
- **Draft** means you pushed it only so the work is not lost. It is unfinished, and reading it is wasted time.

Open it ready, or mark it ready the moment someone else should look. Ready is not mergeable. Approval, the full relevant tests, a screenshot review and the final cleanup still gate the merge, so list the ones still open in the body. A draft cannot merge.

```bash
gh pr create ...           # ready for review
gh pr create --draft ...   # draft
gh pr ready                # draft to ready
gh pr ready --undo         # ready to draft
```

## Title and body

The title is a Conventional Commits subject naming the branch's main change, under 70 characters and with no period. Its scope matches the branch's area, so `feat/dao/*` titles with `feat(dao): …`. The title becomes the subject of the commit that lands, and the release notes list it.

The body uses these sections, and skips one that does not apply rather than filling it with a placeholder:

```markdown
## Summary

- Adds `PgJwkRevoke` DAO for marking keys as revoked.
- Returns `ErrJwkRevokeNotFound` when the target is already revoked or expired.

## Layers changed

- **DAO**: new `pg.jwkRevoke.go` + test; sentinel error added.

## Breaking changes

None.

## Test plan

- [x] `a-novel test --type=go -y` passes
- [ ] CI green

## Tracking

Closes a-novel/.github#412 · Epic a-novel/.github#405 · milestone "JSON keys: key revocation".
```

- **Summary** gives one to three bullets on what changed and why. Reviewers read the diff for how.
- **Layers changed** lists only the layers the branch touches. Leave it out when one layer changed and the title says which.
- **Breaking changes** reads `None.`, or lists each break with its migration steps. It matches the commits: a `!` or a `BREAKING CHANGE:` footer on the branch appears here.
- **Test plan** checks what you verified. What still gates the merge stays unchecked, such as deferred tests or a screenshot review.
- **Tracking** names the Task, its Epic and their milestone, as [Link the planning issues](#link-the-planning-issues) describes. Only a pull request with no planning issue leaves it out.

Write the body for what the diff cannot say: why the change, which tradeoff it took, what a reviewer should scrutinize. Leave out file lists, mechanical renames and "updated X to Y" bullets, which the diff already shows. Keep local links, such as a Storybook on `localhost`, out of it: they die with your machine's session.

## Link the planning issues

A reader traces the pull request to its planning issues from the pull request itself. Read the Task's milestone and parent, the Epic or a Feature under it:

```bash
TASK=412
ISSUE_REPO=a-novel/.github
gh issue view "$TASK" --repo "$ISSUE_REPO" --json milestone,parent \
  --jq '{milestone: .milestone.title, due: .milestone.dueOn, parent: .parent.url}'
```

- **Milestone.** The pull request carries its Task's milestone, through `gh pr create --milestone "<milestone>"` or `gh pr edit`. Each repository holds its own milestones. When the pull request's repository has none of that name, create one with the same name and due date. GitHub silently drops a milestone set without write access, so read it back with `gh pr view --json milestone`:

  ```bash
  REPO=a-novel/service-json-keys
  gh api "repos/$REPO/milestones" -f title="JSON keys: key revocation" \
    -f due_on=2026-12-20T00:00:00Z
  ```

- **Full references.** Write every issue as `<org>/<repo>#<n>`, even in the same repository. A bare `#<n>` resolves to the pull request's own repository, so a planning issue in a `.github` repository goes unlinked and freezes on the board.
- **Closing keyword.** On a pull request into the default branch, the Task reads `Closes <ref>`. The keyword is the only signal the board reads to move the Task: to In review when the pull request is ready, to Awaiting release when it merges. GitHub ignores closing keywords on a pull request into any other base, such as a `v<N>` branch. That pull request writes `Task <ref>`, and its Tracking section is its only link to the Task.
- **References that stay open.** GitHub reads `close`, `fix` or `resolve`, in any form or case, with or without a colon, before a reference anywhere in the body or a commit message. On merge it closes what that reference names, pull requests included: a body reading `the same fix: <refs>` closed the five sibling pull requests it listed. Put every reference the merge must not close after another word, such as `Related:` or `With`.
- **The board.** A pull request is never a board item. Copy none of the Task's Priority, Size or labels onto it: a second card drifts from the first.
- **The `epic:<N>` label.** Leave it off. A maintainer applies it to switch on the Epic's atomic landing, and applying it needs triage access. The Epic reference in the Tracking section links the pull request to its Epic.

## Metadata left to automation

- **Assignee:** the `auto-assign-author` workflow assigns the author. A bot's pull request stays unassigned.
- **Reviewers:** the repository's `.github/CODEOWNERS` requests them. Request a specific person only when you want that person.
- **Labels:** a reviewer adds the ones that approve a head, as [CI checks](/process/ci#labels-that-approve-one-head) lists. Add no other label.
- **Project:** none.

## Stacked pull requests

A branch that builds on another open pull request takes that branch as its base. Push the parent first and open its pull request:

```bash
gh pr create --base feat/dao/jwk-revoke ...
```

Then link the pull requests into a [GitHub stack](https://docs.github.com/en/pull-requests/get-started/about-stacked-prs), from the website or with the `gh stack` extension. A base branch alone forms no stack.

When a parent in a stack squash-merges, GitHub retargets the next pull request to `master` and rebases its commits within seconds, signing them itself, and CI runs on the new head. Push nothing then. Compare the new head's tree with the one you reviewed, which prints nothing when the parent merged as reviewed:

```bash
git fetch origin
git diff <reviewed-head> <new-head>
```

Rebase and push only when GitHub leaves the pull request conflicting. A pull request in no stack is only retargeted: rebase it onto `master`, which drops the parent's commit, and push.

A platform's or uikit's screenshot approval waits for that retarget. The `allow-screenshot-change` label counts only on a pull request into `master`, so on a stacked one it does nothing, and `test-browser` and `visual-comparison` stay red. Review the drift and add the label once the pull request targets `master`: its references then hold the parent's changes.

## Update a pull request

Edit the title or body in place, and push new commits for code. The pull request follows its branch. Never close and reopen one to fix it: that loses its review threads and its CI history.

```bash
gh pr edit --title "feat(dao): add revoke repository with soft-delete"
gh pr edit --body-file body.md
```

## Merge

A pull request merges once:

- a maintainer or an admin approved its latest head, after its last push;
- every review thread is resolved, as [Reviews](/process/reviews) describes;
- every required check passes, as [CI checks](/process/ci#what-gates-a-merge) lists;
- it is ready for review, and its Epic, when it has one, lands as a whole.

Then add it to the merge queue with **Merge when ready**, or from the terminal. The queue picks the squash method itself, so pass no method flag:

```bash
gh pr merge <n>
```

The queue tests it on the latest `master` and lands it, or drops it with the reason in its timeline.

An admin's own pull request needs someone else's approval like any other. When no other reviewer can give it, the admin, after reviewing their pull request, records the approval through the repository's `approve-pr` workflow, which refuses anyone but an admin and any pull request they did not open:

```bash
REPO=a-novel/service-json-keys
PR_URL=https://github.com/a-novel/service-json-keys/pull/321
gh workflow run approve-pr.yaml --repo "$REPO" --ref master \
  --field pull_request="$PR_URL"
```
