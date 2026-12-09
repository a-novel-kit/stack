# Git

Every repository lands a pull request as one commit on `master`, and that commit's subject is the pull request's title. The releases read those subjects: a `feat` since the last tag makes the next release a minor, and the titles fill its notes. The rules on this page keep that history short, readable and checkable by machine.

## How a change lands

You work on a branch and open a [pull request](/process/pull-requests). Once it is approved and green, the merge queue tests it on the latest `master` and squash-merges it:

- The landed subject is the pull request's title, followed by its number: `fix(dao): lock the key row before revoking (#212)`.
- The landed body is every commit message of the branch, one after the other.

Two rulesets guard that history, as [Configure repositories](/sysadmins/repositories#rulesets) details:

- **`master`** requires signed commits and passing checks, refuses force pushes and deletion, and takes changes through the merge queue only. Admins and the release App can bypass it. Never push to `master` yourself, even with those rights.
- **`commit-messages`** checks the subject of every commit you push, on every branch, against Conventional Commits. A push carrying any other subject is refused, so a work-in-progress commit cannot leave your machine.

## Branch names

```text
<type>/<area>/<short-description>
```

- **type** is a [commit type](#types), such as `feat`, `fix`, `refactor`, `chore`, `ci` or `docs`.
- **area** is the [scope](#scopes) of the branch's main change.
- **short-description** is two to five kebab-case words naming what the branch achieves.

```text
feat/proto/add-key-revoke-rpc
feat/handlers/grpc-jwk-revoke
fix/dao/search-returns-deleted-keys
refactor/core/extract-key-rotation-logic
chore/skills/feature-workflow
docs/pkg/update-client-examples
```

Branch names are lowercase, with no underscore and no slash inside a segment. A working branch carries no version number. Two kinds of long-lived line do, and only admins and the release App create them: `release/vX.Y` holds a released minor and its backports, and `v<N>` develops the next major until its release replaces `master`. [Releases](/process/releases) covers both.

## Commit messages

Every commit follows [Conventional Commits](https://www.conventionalcommits.org/):

```text
<type>(<scope>): <description>

[optional body]

[optional footers]
```

```bash
git commit -m "feat(dao): add soft-delete repository for key revocation"
```

### Types

The `commit-messages` ruleset accepts these eleven types and no other:

| Type       | Use when                                                                         |
| ---------- | -------------------------------------------------------------------------------- |
| `feat`     | Adding a capability, such as an endpoint, a field or a flag                      |
| `fix`      | Correcting a bug or incorrect behavior                                           |
| `refactor` | Restructuring code without changing behavior or API surface                      |
| `perf`     | Improving performance with no functional change                                  |
| `test`     | Adding or fixing tests only                                                      |
| `docs`     | Documentation only: comments, `doc.go`, `openapi.yaml`, guides                   |
| `style`    | Formatting only, with no change in meaning: whitespace, quotes, import order     |
| `build`    | The build system: Dockerfiles, compose files, bundler or workspace configuration |
| `ci`       | CI and workflow changes only                                                     |
| `chore`    | Maintenance that fits no other type, such as a dependency bump                   |
| `revert`   | Reverting an earlier commit                                                      |

Type a commit by its main change. A handler and its tests are a `feat`, since the tests ship with it. A commit that only adds tests for existing code is a `test`.

### Scopes

The scope names the area a commit changes, by layer rather than by feature. In a service:

| Scope        | Covers                                          |
| ------------ | ----------------------------------------------- |
| `proto`      | Protobuf definitions (`internal/models/proto/`) |
| `migrations` | Database schema (`internal/models/migrations/`) |
| `dao`        | Data access layer (`internal/dao/`)             |
| `core`       | Business logic (`internal/core/`)               |
| `handlers`   | gRPC and REST handlers (`internal/handlers/`)   |
| `config`     | Configuration (`internal/config/`)              |
| `lib`        | Shared utilities (`internal/lib/`)              |
| `pkg`        | Exported Go client (`pkg/go/`)                  |
| `pkg-js`     | Exported JS/TS client (`pkg/js/`)               |
| `cmd`        | Targets (`cmd/`)                                |
| `builds`     | Dockerfiles and compose files (`builds/`)       |
| `scripts`    | Shell scripts (`scripts/`)                      |
| `ci`         | GitHub Actions workflows (`.github/`)           |
| `deps`       | Dependency bumps (`go.mod`, `package.json`)     |

Other repositories name their own areas the same way, such as `skills` for the stack's `.agents/skills/`. When a commit touches several areas of the same weight, pick the main one. Leave the scope out of a change that cuts across every layer, such as a rename.

### Description

- Use the imperative, present tense: "add key rotation endpoint", not "adds" or "added".
- Keep the whole subject, type and scope included, under 70 characters, with no period at the end. That is the limit of a pull request title, which becomes the landed subject.
- Say what the change achieves. The reader has the diff for how.

The subject carries the message. `git log --oneline`, `git blame` and the release notes show it, and most readers go no further.

### Body

Leave the body out of most commits. The squash merge joins every message of the branch into the landed commit, so bodies pile up into prose nobody scrolls past. A body earns its place only when it carries what neither the subject nor the diff can show:

- a constraint that forced a non-obvious approach, which a later reader would otherwise "clean up" and break;
- the failure a `fix` repairs, when the diff does not show the symptom, such as a race, a CI-only break or a bug in a dependency.

Keep it to one or two sentences, wrapped at 72 characters. Never restate the subject, summarize the diff or list the files.

```bash
git commit -m "$(cat <<'EOF'
fix(dao): lock the key row before revoking

Concurrent revokes both read the key as ACTIVE and wrote two audit
entries; SELECT ... FOR UPDATE is what serialises them.
EOF
)"
```

Footers, such as `BREAKING CHANGE:` and `Co-authored-by:`, are not prose: keep them whole. Longer reasoning has homes that readers reach:

| Reasoning                                   | Goes in                                                |
| ------------------------------------------- | ------------------------------------------------------ |
| What the change does and why, for reviewers | The [pull request description](/process/pull-requests) |
| A design decision or a rejected option      | The planning issue, in its body or its discussion      |
| Something a reader of the code needs        | A [code comment](/practices/code-comments)             |

### Breaking changes

Mark a breaking change with `!` after its type, and add a `BREAKING CHANGE:` footer saying what breaks and how to migrate:

```text
feat(proto)!: remove deprecated KeyUsage enum value

BREAKING CHANGE: KeyUsage.LEGACY is removed. Callers using this value
must migrate to KeyUsage.AUTH before upgrading.
```

A change is breaking when it:

- removes or renames a protobuf field, message or service;
- removes or renames an exported Go type, function or constant in `pkg/go`, or an exported TypeScript type or function in `pkg/js`;
- removes a REST endpoint, or changes its path, its response shape or its meaning;
- changes a database column's type, or removes a column.

On `master`, a breaking change releases as a minor. A major is a planned `v<N>` branch, as [Versions](/process/versions) explains.

### AI co-authors

When an AI agent wrote part of a commit, its `Co-authored-by:` footer credits it, as [Credit AI co-authors](/ai/attribution) describes.

## One commit per pull request

Push a pull request as one signed commit. Commit checkpoints as often as you like while you work, then fold them into one commit before the first push. `BASE` is `origin/master`, or the parent branch of a [stacked pull request](/process/pull-requests#stacked-pull-requests):

```bash
BASE=origin/master
git fetch origin
git reset --soft "$(git merge-base "$BASE" HEAD)"
git commit
```

The squash merge lands one commit either way, and its body repeats every message of the branch, so checkpoint messages would land as noise. After the first push, each review round adds one commit, as [Reviews](/process/reviews#commits-for-a-review-round) describes.

- **Stage files by path**, never with `git add -A` or `git add .`. A clone or worktree inside an untracked folder of a checkout is a repository of its own, and a blanket add stages it as a gitlink, a bogus submodule entry. `git show --stat HEAD` shows it as a `tmp/… | 1 +` line. `git rm` and `git mv` stage at once, so unstage everything with `git restore --staged .` before you commit a subset by path.
- **Commit generated files with the change that required them.** Protobuf bindings and mocks go in the commit of the `.proto` or interface change that `pnpm generate:go` answered.
- **Never commit a secret**: no `.env` file, no master key, no real credential.
- **Never skip a hook** with `--no-verify`. A hook that blocks a commit points at what CI would refuse too.

## Keeping a branch current

Fetch `origin/master` right before every push, and rebase onto it only when it matters:

- the branch conflicts with it, which `git merge-tree --write-tree origin/master HEAD` reports by exiting 1;
- the branch needs a change that landed there;
- the repository is `infra`, whose plans would undo whatever merged since.

Otherwise push the branch as it is. The merge queue tests every pull request on the latest `master`, so a pull request needs no update to enter it. When you do rebase, push with a lease, which refuses to overwrite commits someone else pushed:

```bash
git fetch origin
git rebase origin/master
git push --force-with-lease
```

Never use plain `--force`. Never merge `master` into your branch: the merge commit's subject fails the `commit-messages` ruleset. GitHub's **Update branch** button writes that merge, and its **Update with rebase** rewrites your commits without your signature, as [Commit signing](/dependencies/signing) warns.

## Rewriting history

- **Never amend a pushed commit.** Review threads and CI runs point at its SHA, and a rewrite strands them. Add a commit instead. The rebase above replays your commits unchanged, so it stays allowed.
- **Fold fixups before the first push.** The ruleset refuses `fixup!`, `squash!` and `amend!` subjects. Fold them with `git rebase --autosquash <base>`, or write the follow-up as its own Conventional commit.
- **Finish a conflicted rebase with `git rebase --continue`**, after `git add`. A `git commit --amend` there folds your resolution into the commit replayed before it and replaces its message. To undo that, `git reset --soft` to that commit from `git reflog`, commit the difference, and compare `HEAD^{tree}` with the amended tree to prove nothing else moved.
- **Revert with git**, since GitHub's **Revert** button writes a `Revert "…"` subject that the ruleset refuses:

  ```bash
  SHA=0123abc
  git revert --no-commit "$SHA"
  git commit -m "revert: <reverted subject>" -m "This reverts commit $SHA."
  ```

A commit you lost to a bad reset or checkout is unreferenced, not deleted. Find it in `git reflog` and point your branch back at it with `git branch -f <branch> <sha>`.

## Checkouts and worktrees

The stack and each repository under `app/` and `kit/` are separate repositories, each with its own `master`. Start new work in every checkout it touches from a clean tree and a freshly pulled `master`:

```bash
CHECKOUT=app/service-json-keys
git -C "$CHECKOUT" status --porcelain
git -C "$CHECKOUT" switch master
git -C "$CHECKOUT" pull --ff-only
```

`status` prints nothing on a clean tree. `--ff-only` stops instead of inventing a merge commit when your local `master` drifted. A branch cut from a stale `master` re-runs work that already landed and needs a rebase later. A branch whose pull request merged is finished: branch again from `master`.

Work on a second task in a worktree of its own. Git refuses to check out one branch in two places, so neither task can take the other's branch:

```bash
git worktree add ../service-json-keys-revoke feat/dao/revoke-keys
```

Run a worktree's checks from inside it, after installing its dependencies there. A tool started from the main checkout reads that checkout's ignore files: in the stack, which ignores `tmp/`, Prettier skips every file of a worktree under `tmp/` and still reports success.

## Git LFS

`kit/ui-assets` keeps its raw images in Git LFS. GitHub keeps every LFS object pushed to it: deleting the file or rewriting history frees no storage, and only deleting the repository or a GitHub Support request does. Squash the iterations of an image into one commit before pushing, so only its final version uploads.

Check `git lfs version` before committing under an LFS path. Without git-lfs, git ignores the attribute and commits the file as an ordinary blob. A clone without git-lfs's pre-push hook pushes pointers whose content never reaches GitHub, so push the objects first there:

```bash
git lfs push origin "$(git branch --show-current)"
git push
```
