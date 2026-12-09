---
name: write-go-kit
description: >
  Write or review shared Go libraries under a-novel-kit, including golib and jwt, or decide whether
  a capability belongs in golib. Apply stricter dependency/package rules alongside write-go;
  excludes JS/TS and kit/workflows.
---

# Go: a-novel-kit shared libraries

Go in the `a-novel-kit` shared libraries checked out under `kit/` (`golib`, `jwt`, and any future
graduate). They have no service layering. Load `write-go` and `write-go-tests` alongside this
skill, and `document-code` when documenting. For an a-novel service, load `write-go-service`
instead.

## Read first

| When you                                          | Read                                                                                                                                           |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Decide whether code belongs in golib              | [What goes in golib](../../../docs/practices/go-libraries.md#what-goes-in-golib), then `kit/golib/CONTRIBUTING.md#the-bar-for-additions`       |
| Add or lay out a golib sub-package or its presets | `kit/golib/CONTRIBUTING.md#package-layout`                                                                                                     |
| Add a dependency to a library                     | [Dependencies in a library](../../../docs/practices/go-libraries.md#dependencies-in-a-library)                                                 |
| Document an export                                | [Documentation](../../../docs/practices/go-libraries.md#documentation)                                                                         |
| Rename, reshape or remove an export               | [Change or remove an export](../../../docs/practices/go-libraries.md#change-or-remove-an-export), `kit/golib/CONTRIBUTING.md#breaking-changes` |
| Graduate a golib package                          | [Graduate a package](../../../docs/practices/go-libraries.md#graduate-a-package)                                                               |
| Touch scripts, modfiles, Renovate, CI or releases | [Repository setup](../../../docs/practices/go-libraries.md#repository-setup)                                                                   |
| Test a library, or run golib's PostgreSQL tests   | [Library tests](../../../docs/practices/go-testing.md#library-tests), `kit/golib/CONTRIBUTING.md#run-the-postgresql-tests`                     |
| Check a length before a `crypto/cipher` call      | [Decryption input](../../../docs/practices/go.md#decryption-input), `kit/jwt/CONTRIBUTING.md#security`                                         |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Before touching anything

Read the repository's existing code, README and CONTRIBUTING, and copy the established pattern. When
it is unclear whether code is generic or about the domain, ask the developer.

## Decisions that stay with the developer

- **A new dependency.** Propose it with the alternatives spelled out, and expect the answer to lean
  no in a kit repository. Never add one without explicit approval.
- **Graduation.** When a golib sub-package looks ready for its own repository, flag the candidate;
  never move it unprompted.

## Cross-repo work

Load **`manage-versions`** when a kit change supports a service or the reverse, and before removing
or reshaping an export, to survey every consumer in both organizations. The library merges and
releases first; the service takes the release through Renovate before merging. Load
**`write-proto`** for `.proto` changes in a kit repository.
