# Bash

This page is about the few shell scripts the repositories keep. Most tooling lives in the `a-novel` CLI, where Go gives it tested flag parsing, real errors and consistent help. What remains is small: a service's developer scripts in `scripts/`, its container entrypoints in `builds/`, and the checks infra and the kit libraries run in CI. Each script stops on its first failure, cleans up after itself and runs on every system the team uses.

## Prefer the CLI

Before you write a script a developer runs, ask whether it belongs in the CLI. New tooling is a Cobra subcommand under `cli/internal/cli/` in the stack, as its [contributing guide](https://github.com/a-novel-kit/stack/blob/master/CONTRIBUTING.md#adding-a-command) describes. The stack's own scripts became `a-novel core sync` and `a-novel core bot-comment` that way. Only a tiny shim, often one CI calls, stays in Bash, where a command outweighs the script.

A script that grows banners, progress steps or spinners has become a command: move it into the CLI.

## What stays out of Bash

Releases run in CI. A repository's release workflow sizes the release from its commits, then the `release-core` action of `a-novel-kit/workflows` bumps the version, tags it and creates the GitHub Release, as [Releases](../process/releases.md) describes. Image builds and package publishing run in the same workflows' composite actions. No repository keeps a local publish script: each copy drifted on its own, and one pnpm major broke two of three at once.

Never trigger the release workflow to test a script: it cuts a real release.

## Structure

A script opens with its interpreter and the options that make it stop on failure, then a comment saying what it does and when to run it:

| Script                                                             | First lines                                      |
| ------------------------------------------------------------------ | ------------------------------------------------ |
| A service script, in `scripts/` or `builds/`                       | `#!/bin/bash`, then `set -e`                     |
| An infra or kit script                                             | `#!/usr/bin/env bash`, then `set -euo pipefail`  |
| A script that runs in a minimal image, such as infra's smoke check | `#!/bin/sh`, then `set -eu`, in POSIX shell only |

`set -e` stops the script at the first failed command. A failed build then ends the run with its own error, instead of the next steps failing on what it never produced. `-u` refuses an unset variable, and `pipefail` fails a pipeline when any of its commands fails. A Bash script uses Bash features such as `$OSTYPE` and `[[`, so it names `bash`, never `sh`. A workflow's inline steps follow [Workflows](./workflows.md).

```bash
#!/bin/bash
# Renders localized email sources to the HTML embedded by the mails package.
# Pass --validate to check sources without writing generated files.

set -e
```

The body follows in order: the argument check, the variables, the cleanup trap, then the work.

## Arguments and quoting

A script that takes arguments checks them first, before any work, and prints its usage to stderr:

```bash
if [ "$#" -gt 1 ] || { [ "$#" -eq 1 ] && [ "$1" != "--validate" ]; }; then
  printf 'Usage: %s [--validate]\n' "$0" >&2
  exit 1
fi
```

- `$0` names the script however it was called.
- `printf` behaves the same everywhere, where `echo`'s handling of `-e` and `-n` varies.

Quote every expansion: `"$2"`, `"${APP_NAME}"`. An unquoted one splits on spaces and expands globs. A list meant to split into separate arguments stays unquoted, with a `# shellcheck disable=SC2046` comment saying so.

## Cleanup

A script that starts containers or servers registers a trap that stops them, however the script ends:

```bash
PROJECT="service-template-check"
COMPOSE_FILE="$PWD/builds/podman-compose.yaml"

cleanup() {
  podman compose -p "$PROJECT" -f "$COMPOSE_FILE" down --volumes
}
trap cleanup INT EXIT
```

- Trap `INT` and `EXIT` only. With `set -e`, a failure exits the shell and fires `EXIT`, so an `ERR` trap runs the cleanup twice.
- Name the function `cleanup`, after what it does.
- Register the trap before sourcing anything or starting any process.
- Let the `EXIT` trap tear down at the normal end too, rather than calling `down` a second time.

## Waiting for readiness

`podman compose up -d` returns once the containers exist, before they are ready. The CLI waits for health itself before it runs a target or a test, so a script rarely needs to. When one does, it polls with a deadline:

```bash
elapsed=0
until curl -sf "${REST_URL}/v0/ping" > /dev/null 2>&1; do
  elapsed=$((elapsed + 1))
  if [ "$elapsed" -ge 60 ]; then
    printf 'error: the REST server was not ready within 60s\n' >&2
    exit 1
  fi
  sleep 1
done
```

A container with a `HEALTHCHECK` is polled through <span v-pre>`podman inspect --format '{{.State.Health.Status}}'`</span> until it reads `healthy`, with stderr silenced since the container may not exist at the first poll. Allow 30 to 60 seconds, the upper end for a standalone image that migrates before it serves. `curl` ships with Linux and macOS, while `wget` is absent from macOS by default.

## Environment

The daemon allocates ports and URLs, so a script reads them from `a-novel run env`, as [Run services](../cli/services.md#reach-a-running-service) shows. A default that a caller may override takes the assign-if-unset form, which keeps a value already exported:

```bash
POSTGRES_PORT="${POSTGRES_PORT:=5432}"
export POSTGRES_PORT
```

Source a file with `.`, the POSIX form, so its exports reach the calling shell: `. "$PWD/scripts/defaults.sh"`.

## Portability

The CLI supports Linux, macOS and WSL2, so a developer script runs on GNU and BSD tools alike.

- `sed -i` takes no argument on GNU and requires `''` on macOS. Branch on `$OSTYPE`:

  ```bash
  case "$OSTYPE" in
    darwin* | bsd*) sed -i '' -E "s|pattern|replace|g" "$file" ;;
    *) sed -i -E "s|pattern|replace|g" "$file" ;;
  esac
  ```

- `timeout` is absent from macOS without coreutils. Poll with an elapsed counter instead.
- `readlink -f` is absent from macOS. Use `realpath`, or build the path from `$PWD` or `$0`: `"$(cd "$(dirname "$0")/.." && pwd)"`.
- Prefer `[ … ]` to `[[ … ]]` unless you need a regex or a compound test inside it.

## Output

Errors and warnings go to stderr, successes and progress to stdout. Keep formatting to plain `printf`, with no shared helper library. Colors are optional. When a script uses them, it honors `NO_COLOR` and colors only a terminal:

```bash
if [ -z "${NO_COLOR:-}" ] && [ -t 1 ]; then
  RED=$'\033[31m'; GREEN=$'\033[32m'; RESET=$'\033[0m'
else
  RED=""; GREEN=""; RESET=""
fi

printf '%s✓%s %s\n' "$GREEN" "$RESET" "service-json-keys updated"
printf '%s✗%s %s\n' "$RED" "$RESET" "remote unreachable" >&2
```

Green marks a success, yellow a warning and red an error. Set no background, and avoid bright white and bright black, which vanish on one theme or the other.

Build a separator line with a Bash loop or `printf -v`, never `tr ' ' '─'`. `tr` works byte by byte, so it writes only the first byte of the three-byte `─`, and the terminal shows garbage.

## Checks

```bash
bash -n scripts/mjml.sh   # syntax only, runs nothing
```

Then run the script where it cannot harm anything: a local stack, without production credentials. Run test suites through `a-novel test`.

The `lint-shell` CI job runs shellcheck over every tracked `*.sh` file and over the Bash steps of the repository's workflows and actions. The `lint-dockerfile` job's hadolint shellchecks each `RUN` block too.

## Deep dive: traps that pass review

- **A command substitution used as a `case` or test word.** `set -e` never sees its failure: `case "$(gh api …)" in` matches an empty string and the script carries on. Assign it first, `state="$(gh api …)"`, so a failed call stops the script.
- **A process per loop iteration.** Each command substitution, `jq`, `grep` or `gh api` call inside a loop starts a process, and an API call also spends rate limit. Run the tool once over the whole input and loop over its output. Resolve what a poll loop never changes, such as an instance name, before the loop.
- **The same value computed twice.** Store it once: `VERSION="$(node -p "require('./package.json').version")"`.
- **Rows split on tabs.** Tab is IFS whitespace, so `@tsv` read with `IFS=$'\t' read` collapses empty fields and shifts the rest left. Join a row's fields with the unit separator, `join("\u001f")`, and read them with `IFS=$'\x1f' read -r a b c`.
- **A recursive function in a pipeline.** Each level starts a subshell. Walk the tree with a worklist array instead.
- **Control flow at the end of a long line.** A `continue`, `return` or `exit` after a long `echo … | tee` sits where nobody reads it. Give it its own line, and turn a long loop body into a function with early `return`s.
