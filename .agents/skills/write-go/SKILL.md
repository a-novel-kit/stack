---
name: write-go
description: >
  Apply base Go conventions in either organization: naming, errors, context, time, secrets,
  dependencies, formatting, and lint. Add write-go-service or write-go-kit where applicable.
---

# Go Conventions (common)

The base layer for Go in every a-novel and a-novel-kit repository, whatever the repository kind: a
service, a shared library or a tool.

## Read first

| When you                                                                                                        | Read                                                                                                                                                                      |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Start in a package                                                                                              | [Match the code around you](../../../docs/practices/go.md#match-the-code-around-you)                                                                                      |
| Run the scripts, or lint disagrees with CI                                                                      | [Tooling](../../../docs/practices/go.md#tooling)                                                                                                                          |
| Add, reuse or remove a dependency, or fix a govulncheck report                                                  | [Dependencies](../../../docs/practices/go.md#dependencies)                                                                                                                |
| Name a package, file, identifier or default                                                                     | [Naming](../../../docs/practices/go.md#naming)                                                                                                                            |
| Write a constructor or take a pointer                                                                           | [Constructors and pointers](../../../docs/practices/go.md#constructors-and-pointers)                                                                                      |
| Shape declarations, parameters and loops                                                                        | [Code shape](../../../docs/practices/go.md#code-shape)                                                                                                                    |
| Create, wrap or handle an error                                                                                 | [Errors](../../../docs/practices/go.md#errors)                                                                                                                            |
| Report an error on a span                                                                                       | [Reporting errors](../../../docs/practices/go-telemetry.md#reporting-errors)                                                                                              |
| Pass a context or capture the time                                                                              | [Context and time](../../../docs/practices/go.md#context-and-time)                                                                                                        |
| Handle a credential or other secret                                                                             | [Secrets](../../../docs/practices/go.md#secrets)                                                                                                                          |
| Write per-request or per-item code                                                                              | [Keep simple code fast](../../../docs/practices/simplicity.md#keep-simple-code-fast), then [performance traps](../../../docs/practices/go.md#deep-dive-performance-traps) |
| Share state across goroutines, run a subprocess, serve a stream or socket, build a URL or DSN, or decrypt input | [Correctness traps](../../../docs/practices/go.md#deep-dive-correctness-traps)                                                                                            |
| Shape code for a reader                                                                                         | [Shape code for a scanning reader](../../../docs/practices/simplicity.md#shape-code-for-a-scanning-reader)                                                                |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Load alongside

- [develop-feature](../develop-feature/SKILL.md) for drafting, agreement, test timing and final
  cleanup. Use focused checks while the solution is discussed; complete the relevant regression
  suite after issue scope approval.
- **`write-go-service`** in an `a-novel` service (`app/service-*`), for its layering, transactions,
  telemetry and layer tests.
- **`write-go-kit`** in an `a-novel-kit` library (`kit/golib`, `kit/jwt`), for the library bar.
- **`manage-versions`** when work spans repositories that must stay version-compatible to merge.

## Look up the API before you use it

Before writing code against an external package or a non-trivial stdlib API, check its
`pkg.go.dev` docs and its README or release notes. APIs evolve, and the first approach that comes
to mind is often not the idiomatic one. When implementing, do not re-research online practices,
which `plan-feature` already did; do read the documentation of the modules already in `go.mod` for
the task at hand.

A module not yet in `go.mod` needs the developer's explicit approval before you add it, small
utilities included.

## After every edit

Run, in this order, after any change to Go files:

```bash
pnpm generate:go   # only after changing an interface or a .proto file
pnpm format:go
pnpm lint:go
```

In a service, `generate:go` also records the migration snapshots: start the service's database
first, as [Test the migrations](../../../docs/practices/migrations.md#test-the-migrations) shows.

Fix what `lint:go` flags in a file you touched, even when you did not introduce it. When lint fails
locally and CI is green on the same commit, clean the cache before you believe it, as
[Tooling](../../../docs/practices/go.md#when-lint-fails-locally-and-passes-in-ci) explains; do not
edit code to appease a finding that a cold run drops.

Then, before the change is done:

1. Load **`write-go-tests`**. After scope approval, complete tests for meaningful changed behavior
   and regression risks, not a quota per file, and run the affected suites. Earlier, write only the
   tests the draft needs.
2. Load **`document-code`** for the doc comments of every symbol you added or changed.

`write-go-service` adds the `write-openapi` step when a REST contract changes; `write-go-kit` adds
the public-API obligations of a graduated package.
