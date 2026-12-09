# Workspace hygiene

Read this reference when routed here by [git-conventions](../SKILL.md). Its rules apply to the selected work.

## Workspace Hygiene

### Before you start

Load [develop-feature](../../develop-feature/SKILL.md) for stage timing. A clean tree on a freshly
pulled `master`, in every checkout the task touches, applies when starting new work, as
[Git: checkouts and worktrees](../../../../docs/process/git.md#checkouts-and-worktrees) shows. An
owned, ongoing local draft may be dirty and must be preserved: resume it without resetting,
stashing, or discarding the draft to satisfy a new-task pre-flight.

Unrecognized uncommitted changes, or a checkout on another task's branch, mean **someone else may be
working in this checkout**: the operator in another terminal, or a parallel agent session. The mere
_existence_ of stale unmerged branches is not that signal: a repo that has shipped hundreds of PRs
carries dozens of finished branches nobody deleted, which is why the pre-flight keys on the current
branch and the tree, not on `branch --no-merged`. When someone _is_ working here, their
work-in-progress is invisible to you, and `stash`, `reset`, `checkout -f`, or branching on top of it
can destroy hours of work that exists nowhere else. Leave it untouched and take a checkout of your
own.

**A clean pre-flight expires immediately.** A checkout has one HEAD that nothing holds: a parallel
session running `git checkout` between your `checkout -b` and your `commit` lands your commit on
whatever branch it moved you to, and its own `reset` can then unlink it. For anything longer than a
couple of commands, work in a worktree of your own. A check borrowing the main checkout's
`node_modules` must turn the main checkout's ignore files off, as `prettier --ignore-path /dev/null`
does.

After a collision, recover the commit from the reflog, put local `master` back with
`git branch -f master origin/master`, clear your own stray files out of the shared tree so the other
session does not commit them, and leave everything of theirs alone.

For a scratch checkout of the whole workspace, use a stack of your own, as
[Work in parallel stacks](../../../../docs/cli/stacks.md) describes, and `use-a-novel-cli`.

Resuming a branch **you** created earlier in the same session is your own work; carry on with it.

### When you are done

**Touch only what this session created**, unless the developer explicitly says otherwise. A request
to clean up or clear worktrees, branches, stacks or issues means yours: the worktrees and branches
you added, your subagents' worktrees, your scratch stacks and containers, and the issues and pull
requests you opened. List them as you create them, so cleanup removes exactly that list. A global
cleanup that owns the whole workspace is always requested explicitly; a bare "clean up" never is one.

Remove each item by the exact path, name or ID you listed: `git worktree remove <path>`,
`podman rm -v <container>`, `podman rmi <image>`, never a store-wide prune or a delete selected by
filter, as [what not to clean up by hand](../../../../docs/cli/stacks.md#what-not-to-clean-up-by-hand)
explains.

A subagent acts on its prompt. When you delegate work that may create or remove worktrees, branches,
containers, volumes or images, state this rule in the prompt: the agent removes only what it created,
by name, and leaves everything else.

Everything else stays, however finished it looks. A clean worktree on a merged branch can still be
the working directory of a live parallel session, and removing it, deleting its branch, or
fast-forwarding a shared checkout pulls that session's ground from under it. Clean, merged and idle
are not ownership. When you cannot tell whether something is yours, leave it and ask.

A stack synced for one task is scratch space: prune it once every change is reviewed and approved,
as [Work in parallel stacks](../../../../docs/cli/stacks.md#list-and-remove-stacks) describes. With
each branch pushed, switch each checkout you branched back to its default branch, then run
`a-novel core stacks prune <name> -y`. Run it without rehearsing the state first, since it refuses
a stack still holding work that exists nowhere else. Answer a refusal by pushing that work or
asking, never with `--force`.
