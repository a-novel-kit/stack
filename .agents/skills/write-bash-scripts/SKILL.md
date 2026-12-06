---
name: write-bash-scripts
description: >
  Write or review Bash scripts: errors, cleanup, arguments, readiness, and portability. Load for
  any .sh change, including build, test, entrypoint, and environment scripts.
---

# Bash Script Writing Skill

Shell scripts live in a service's `scripts/` (developer tooling) and `builds/` (container
entrypoints), and in the CI checks of infra and the kit libraries. The developer guide holds every
convention; this skill routes you to it and adds the agent's process.

## Read first

| When you                                            | Read                                                                                                                            |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Consider a new script a developer runs              | [Prefer the CLI](../../../docs/practices/bash.md#prefer-the-cli), [Adding a command](../../../CONTRIBUTING.md#adding-a-command) |
| Touch anything about releases or publishing         | [What stays out of Bash](../../../docs/practices/bash.md#what-stays-out-of-bash), [Releases](../../../docs/process/releases.md) |
| Write a script's header, shebang and options        | [Structure](../../../docs/practices/bash.md#structure)                                                                          |
| Parse arguments or expand variables                 | [Arguments and quoting](../../../docs/practices/bash.md#arguments-and-quoting)                                                  |
| Start containers or create temporary files          | [Cleanup](../../../docs/practices/bash.md#cleanup)                                                                              |
| Wait for a service to come up                       | [Waiting for readiness](../../../docs/practices/bash.md#waiting-for-readiness)                                                  |
| Read ports, URLs or other environment               | [Environment](../../../docs/practices/bash.md#environment)                                                                      |
| Use `sed -i`, `timeout`, `readlink` or another tool | [Portability](../../../docs/practices/bash.md#portability)                                                                      |
| Print progress or errors                            | [Output](../../../docs/practices/bash.md#output)                                                                                |
| Run the checks                                      | [Checks](../../../docs/practices/bash.md#checks)                                                                                |
| Review a script                                     | [Deep dive: traps that pass review](../../../docs/practices/bash.md#deep-dive-traps-that-pass-review)                           |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Before you edit

Read the existing scripts in `scripts/` and `builds/` and follow their patterns. Never write or
revive a local release or publish script.

## After every edit

Run `bash -n <script>`, then run the script in a safe context: a local stack, without production
credentials. Run test suites through `a-novel test` (`use-a-novel-cli`), never through a script of
your own. Never trigger the release workflow to test anything: it cuts a real release.
