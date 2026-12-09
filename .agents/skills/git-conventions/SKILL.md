---
name: git-conventions
description: >
  Manage checkout hygiene, branches, commits, and history. Load when starting or finishing checkout
  work, cleaning up worktrees or branches, creating or naming branches, grouping changes, or writing
  commits; pair with attribute-ai-commits.
---

# Git Conventions

This skill routes an agent's git work: checkout hygiene, branch names, commits and history. The
conventions themselves live in the developer guide, and they drive automation (the rulesets, the
release sizing, the release notes), so follow them exactly.

## Read first

| When you                                                        | Read                                                                                         |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Name a branch                                                   | [Git: branch names](../../../docs/process/git.md#branch-names)                               |
| Write, amend or review a commit message                         | [Git: commit messages](../../../docs/process/git.md#commit-messages)                         |
| Stage files, fold checkpoints before the first push             | [Git: one commit per pull request](../../../docs/process/git.md#one-commit-per-pull-request) |
| Update a branch, rebase or force-push                           | [Git: keeping a branch current](../../../docs/process/git.md#keeping-a-branch-current)       |
| Amend, revert, recover a conflicted rebase or a lost commit     | [Git: rewriting history](../../../docs/process/git.md#rewriting-history)                     |
| Start work in a checkout or a worktree                          | [Git: checkouts and worktrees](../../../docs/process/git.md#checkouts-and-worktrees)         |
| Commit under a Git LFS path                                     | [Git: Git LFS](../../../docs/process/git.md#git-lfs)                                         |
| Sign commits, or commit in a scratch repository or a test suite | [Commit signing](../../../docs/dependencies/signing.md#keep-commits-signed)                  |
| Push, fetch or clone over SSH                                   | [GitHub: share one connection](../../../docs/dependencies/github.md#share-one-connection)    |
| Credit an AI co-author                                          | [Credit AI co-authors](../../../docs/ai/attribution.md)                                      |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Load the procedure for this operation

- Before starting or finishing checkout work, or cleaning anything up, read
  [workspace hygiene](references/workspace.md). Touch only what this session created, cleanup
  included, unless told otherwise; preserve other contributors' work and use an isolated checkout
  for sustained work.
- Before writing a commit, load `attribute-ai-commits` for material AI contributions.
- For publication, PR descriptions, metadata, readiness, and final handoff, load
  [open-pull-request](../open-pull-request/SKILL.md); it owns those mechanics.

`develop-feature` owns stage timing. Existing authorization carries forward; neither a clean
tree nor a local commit alone authorizes publication, merging, or changes to another person's work.
The branch is the logical unit: `implement-feature` cuts one per layer.

## Agent rules

- **Name the files you stage.** These checkouts keep sibling worktrees under an untracked `tmp/`,
  so a blanket `git add -A` stages each one as a gitlink.
- **Never skip hooks** (`--no-verify`) unless the developer explicitly asks.
- **Never push to `master`/`main`, not force-push, not a plain push, without explicit consent.**
  Most contributors lack the access, so the guardrail is already enforced for them; on an admin
  account it is _yours_ to hold, because you have the rights to bypass it. Publish feature branches
  at the stage `develop-feature` authorizes; see [Branch and PR freedom](#branch-and-pr-freedom).

## Reuse the GitHub SSH connection

The one goal: a chain of git operations must not ask a FIDO security key for presence again and
again. Every new SSH connection to GitHub needs a touch. So when you start a chain of network git
operations (push, fetch, pull, clone, `ls-remote`), reuse the shared connection if it is up, or open
it:

```bash
ssh -O check git@github.com 2>/dev/null || ssh -o ControlPersist=1h -fN git@github.com
```

Every operation in the chain rides that connection, which closes once it sits unused for an hour.
Do nothing else around the key: never probe, list, poll or wait on it or on the connection. A probe
opens the device and competes with ssh-keygen for it. When a connection or a signature fails, stop
and tell the developer.

That needs the guide's `~/.ssh/config` block, which makes `ssh -G git@github.com` print a
`controlpath` line. Without it, ask the developer to add the block, and meanwhile prefix each network
git command with the socket the CLI opens itself, never exporting it:

```bash
GIT_SSH_COMMAND='ssh -o ControlMaster=auto -o ControlPath=~/.ssh/a-novel-%C -o ControlPersist=1h' git push
```

A checkout whose pre-push hook runs Git LFS opens a second SSH master on a plain push.
`kit/ui-assets` has that hook, as does any checkout where this check succeeds:

```bash
grep -q lfs "$(git rev-parse --git-common-dir)/hooks/pre-push"
```

Push there with `git -c lfs.ssh.automultiplex=false push`: the per-push form of the setting
[Share one connection](../../../docs/dependencies/github.md#share-one-connection) gives each such
checkout. If the push stalls on LFS lock verification, add the guide's fallback,
`-c lfs.locksverify=false`.

## Branch and PR freedom

Follow [develop-feature](../develop-feature/SKILL.md): during local drafting, keep branches and
checkpoint commits local until the developer agrees on the direction, unless they explicitly
requested publication. A local commit is not itself a reason to push.

After that agreement, pushing a feature branch and opening a PR within the authorized scope need
no repeated permission. Use `open-pull-request` for the checks appropriate to the stage. Clear,
small tasks can take the shorter path defined by `develop-feature`.

PRs can receive review while their planning issues are still being discussed. Preserve review
history, keep scope and deferred coverage visible, and follow the normal history-rewrite rules.
Never treat a draft as exempt from repository safeguards.
