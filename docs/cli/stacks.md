# Work in parallel stacks

A stack is a full workspace. A second one lets you work on another task without touching your branches or running services.

## Create a stack

A stack in the temporary directory is disposable: the system empties it in time. Pick a lasting `STACK_DIR` for a stack you keep.

```bash
STACK_NAME=review
STACK_DIR="${TMPDIR:-/tmp}/a-novel-stacks/$STACK_NAME"
a-novel core stacks new "$STACK_NAME" --root="$STACK_DIR"
a-novel core sync --root="$STACK_DIR"
```

Register it with the daemon, keeping your default stack first:

```bash
export A_NOVEL_STACKS="${A_NOVEL_STACKS:-default:$HOME/git-projects/a-novel},$STACK_NAME:$STACK_DIR"
a-novel core restart --preserve-targets
```

Keep `--preserve-targets`: a bare `core restart` stops the targets running from source. Add the export to your shell profile to keep the stack beyond this shell. Point commands at it with `--stack`:

```bash
a-novel run start service-json-keys/rest --stack="$STACK_NAME"
```

## List and remove stacks

```bash
a-novel core stacks list
a-novel core stacks prune "$STACK_NAME" --dry-run
a-novel core stacks prune "$STACK_NAME"
```

`stacks list` shows what each stack holds: its running targets, its infrastructure and its volumes. A registration whose files are gone, such as a temporary stack the system emptied, follows the list with the hint to drop it from `A_NOVEL_STACKS`.

Prune a stack once its work is done: every change reviewed and approved. Review often turns up more work, and rebuilding a stack to answer one comment costs more than keeping it a few hours longer. Push each branch, then switch each checkout you branched back to its default branch before you prune.

`prune` stops the stack's targets and infrastructure, clears its volumes, then deletes its files. It refuses the default stack. It also refuses a stack whose checkouts hold uncommitted changes, a branch other than the default, or unpushed commits. `--force` prunes it anyway, and that work is lost. Drop its entry from `A_NOVEL_STACKS` afterwards.

Clearing a volume backs it up first, and those backups outlive the stack, so a prune can be undone. `--purge-backups` deletes them too. `--all` prunes every stack but the default:

```bash
a-novel core stacks prune --all -y
```

## What not to clean up by hand

Deleting a stack's directory frees its files only. Its containers keep running on their ports, and its volumes stay in the container store, since neither ever lived in the directory. Prune the stack instead.

The container store is shared by every checkout on your machine. A store-wide `podman system prune`, `podman volume prune` or `podman image prune` removes what other checkouts still need: an unused volume can hold the only copy of another stack's development database. Remove a container, a volume or an image by its exact name:

```bash
podman rm -v "$CONTAINER"
podman volume rm "$VOLUME"
podman rmi "$IMAGE"
```

`a-novel core kill --force` is no cleanup either. It tears down the infrastructure of every service in every registered stack, your default stack's included.

## Run one command in a throwaway stack

```bash
a-novel --sandbox test -y
```

Put `--sandbox` first. It wraps any command except `core`, `run` and `install`, which drive the daemon.
