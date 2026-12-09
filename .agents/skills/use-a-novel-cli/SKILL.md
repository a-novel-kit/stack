---
name: use-a-novel-cli
description: >
  Operate a-novel for tests, builds, releases, services, workspace management, and secrets. Always
  load alongside skills that test, build, release, or start/stop services.
---

# Use the `a-novel` CLI

The `a-novel` CLI tests, builds and runs every repository, and manages the workspace, its stacks and
its secrets. The runbooks and the CLI reference describe each command; this skill holds how an agent
drives the CLI without a terminal, and what it does when a command fails. Load it alongside any skill
that runs tests, builds artifacts, releases, or starts local services.

## Read first

| When you                                                   | Read                                                                                                                                                                                               |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Look up a command, its flags, machine output or exit codes | `cli/README.md` ([Usage](../../../cli/README.md#usage), [Machine output](../../../cli/README.md#machine-output), [Exit codes](../../../cli/README.md#exit-codes)), then `a-novel <command> --help` |
| Run or filter tests                                        | [Test](../../../docs/cli/test-build.md#test)                                                                                                                                                       |
| Check a change before pushing, race detector included      | [Before you push](../../../docs/cli/test-build.md#before-you-push)                                                                                                                                 |
| Understand a test database, a busy or leftover env         | [How tests get a database](../../../docs/cli/test-build.md#deep-dive-how-tests-get-a-database)                                                                                                     |
| Build binaries, bundles or images                          | [Build](../../../docs/cli/test-build.md#build)                                                                                                                                                     |
| Lint, format or generate                                   | [Lint, format and generate](../../../docs/cli/test-build.md#lint-format-and-generate)                                                                                                              |
| Add, rename or review a package script                     | [Package scripts](../../../docs/practices/package-scripts.md)                                                                                                                                      |
| Start, stop, log, inspect or reach a service               | [Run services](../../../docs/cli/services.md)                                                                                                                                                      |
| Answer a daemon or discovery error                         | [When a command fails](../../../docs/cli/services.md#when-a-command-fails)                                                                                                                         |
| Back up, restore or clear a service's data                 | [Back up service data](../../../docs/cli/volumes.md)                                                                                                                                               |
| Store, list or inject a secret, or build with one          | [Manage secrets](../../../docs/cli/secrets.md)                                                                                                                                                     |
| Create, list or prune a stack, or clean up containers      | [Work in parallel stacks](../../../docs/cli/stacks.md)                                                                                                                                             |
| Comment as the organization's bot                          | [Comment as the bot](../../../docs/cli/bot-comments.md)                                                                                                                                            |
| Update or reinstall the CLI                                | [Update](../../../docs/cli/index.md#update)                                                                                                                                                        |
| Sync over the shared SSH connection                        | [Share one connection](../../../docs/dependencies/github.md#share-one-connection)                                                                                                                  |
| Change the CLI itself                                      | [How the CLI works](../../../CONTRIBUTING.md#how-the-cli-works)                                                                                                                                    |

Read the linked sections before acting; this skill holds only the agent-specific process.

Repository settings, rulesets and required checks have no command. They change through a pull
request to a-novel/infra's GitHub root, planned by `plan-github` and applied on merge, as
`write-infra` describes. Settings the root does not manage are core's.

## Drive the CLI without a terminal

- **Pass `-y` to `test` and `build`.** Both skip the picker without a terminal anyway, but `-y`
  states the intent and survives a stray pseudo-terminal. Add `--dry-run` to see the targets first.
- **Pass `-y` to `core stacks prune`.** Without a terminal, its prompt reads an empty answer,
  prints `skipped` and exits 0, so the stack survives unreported.
- **Never launch `run ui`.** `run watch`, `run logs --follow` and `run ps --watch` stream until
  stopped: start them in the background. Every other `run` verb completes and returns an exit code.
- **Watch, do not poll.** `a-novel run watch --service=<service>` streams each state change as a
  JSON line, so you react the moment a target turns healthy. Never loop on `run ps`.
- **Ask for `--format=json`** where a command offers it, and branch on the exit code: 2 is your own
  usage error to fix, 1 a failure to report, 130 an interrupt.
- **Use the narrowest target** that covers the changed behavior: a `--type`, a `--dir`, one service.

Generic habits name commands the workspace deleted. Translate them:

| Habit                                       | Command                                                                                |
| ------------------------------------------- | -------------------------------------------------------------------------------------- |
| `make test`, `make test-unit`               | `a-novel test -y`, `a-novel test --type=go -y`                                         |
| `make test-pkg-js`                          | `a-novel test --type=pnpm -y`                                                          |
| `make build`                                | `a-novel build -y`, `a-novel build --type=podman -y`                                   |
| `make lint`, `make format`, `make generate` | `pnpm lint`, `pnpm format`, `pnpm generate`                                            |
| `podman compose up`, `podman logs -f`       | `a-novel run start <service>/<target>`, `a-novel run logs <service>/<target> --follow` |
| `scripts/publish.sh`, `pnpm publish:*`      | The release workflow in CI; no local command                                           |

Describe CI from the `kit/workflows` actions it calls, never from the local commands.

## When a command fails

- Quote a daemon error to the developer verbatim, with the remedy its runbook gives. Never run
  `a-novel core setup` yourself: it prompts on stdin and edits the shell profile.
- A run that warns about a missing secret names it. Tell the developer which secret:
  `github-packages-token` is their own, as
  [The GitHub Packages token](../../../docs/cli/secrets.md#the-github-packages-token) shows, and core
  hands out any other. Never put a stand-in value in its place.
- A command that needs access the developer lacks, such as a bot comment refused for want of Write
  on the dispatcher repository, stops there: say what is missing, as `check-access` describes.

## Stacks for parallel sessions

A new stack syncs before anything else: run `a-novel core sync --root=<new-stack-root>` as the first
command in it, so later commands have checkouts to act on. Prune by exact name only the stacks your
session created, as `git-conventions` describes for the end of a task.

These commands reach other sessions' work, so run them only when the developer asks for them:

- `core stacks prune --all`.
- `core kill`: it stops the machine-wide daemon and the go-exec targets it runs in every stack.
  `core kill --force` also tears down every stack's infrastructure.
- `core restart` without `--preserve-targets`: it stops those go-exec targets too. Registering a new
  stack needs a restart, so keep the flag.
- Any store-wide podman prune.

## Git and comments

Git and pull request operations run with the developer's own `gh` token. Comments meant for a
reviewer post through `a-novel core bot-comment`; a review itself posts with the developer's token,
as `resolve-pr-feedback` describes. Before a `core sync` or a chain of network git commands, open
the shared SSH connection as `git-conventions` shows.
