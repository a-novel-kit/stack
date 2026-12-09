---
name: write-go-service
description: >
  Write or review Go services with cmd/internal/pkg layering. Own consumer interfaces,
  transactions, telemetry, security, and layer tests; load with write-go and write-go-tests.
---

# Go: Backend Services (clean architecture)

Go in the a-novel backend services, shaped as `cmd/` + `internal/{config,lib,dao,core,handlers,models}`
plus an optional `pkg/`. Aim for coherent, idiomatic, minimal code that strictly respects the layers.

## Read first

| When you                                                           | Read                                                                                                                                                      |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Place a file, or check an import direction                         | [Layout](../../../docs/practices/go-services.md#layout)                                                                                                   |
| Name a file or a type                                              | [Names](../../../docs/practices/go-services.md#names)                                                                                                     |
| Add an operation, its interfaces or its mocks                      | [One operation per file](../../../docs/practices/go-services.md#one-operation-per-file)                                                                   |
| Add a setting, a preset or embedded static data                    | [Configuration](../../../docs/practices/go-services.md#configuration), [Static data](../../../docs/practices/go-services.md#static-data)                  |
| Wire `cmd/`: servers, gates, ping and health, process secrets      | [Wiring a target](../../../docs/practices/go-services.md#wiring-a-target), [Faults in Grafana](../../../docs/practices/go-telemetry.md#faults-in-grafana) |
| Write a DAO, map a constraint, or check ownership                  | [Data access](../../../docs/practices/go-services.md#data-access), [SQL](../../../docs/practices/sql.md)                                                  |
| Open, scope or test a transaction                                  | [Transactions](../../../docs/practices/go-services.md#transactions)                                                                                       |
| Validate, orchestrate or batch in core                             | [Core](../../../docs/practices/go-services.md#core)                                                                                                       |
| Write a REST or gRPC handler                                       | [REST handlers](../../../docs/practices/go-services.md#rest-handlers), [gRPC handlers](../../../docs/practices/go-services.md#grpc-handlers)              |
| Touch input, errors in responses, or a security gate               | [Security](../../../docs/practices/go-services.md#security)                                                                                               |
| Change `pkg/go`                                                    | [The Go client](../../../docs/practices/go-services.md#the-go-client)                                                                                     |
| Open a span, name it, set attributes or report an error            | [Go telemetry](../../../docs/practices/go-telemetry.md)                                                                                                   |
| Add or change a REST route or gRPC method, a body, a rate or a cap | [Request limits](../../../docs/practices/request-limits.md)                                                                                               |
| Test a layer                                                       | [Service tests by layer](../../../docs/practices/go-testing.md#service-tests-by-layer)                                                                    |
| Add a service, or change the spans, tables or promises it exposes  | `app/infra/docs/grafana.md`                                                                                                                               |
| Work in `app/service-narrative-engine`                             | [narrative engine](references/narrative-engine.md), on top of the rows above                                                                              |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Load alongside

Load `write-go` and `write-go-tests` with this skill, and `document-code` when documenting. For a
shared library under `a-novel-kit` (`golib`, `jwt`), load `write-go-kit` instead. Route the work
each layer touches:

- SQL, DAO queries and migrations: **`write-sql`**.
- `.proto` files: **`write-proto`**.
- A REST handler change that alters the public contract (an endpoint, a parameter, a response
  shape, a status code): **`write-openapi`**, since the spec is a durable public commitment.
- The service's Grafana coverage or any `gcloud` step: **`write-infra`**.

Keep consumer-owned interfaces and the layer boundaries even with one implementation. Simplify
within them with `prefer-small-solutions`; never flatten the architecture.

`a-novel/service-template` tracks the services' conventions. A change that sets or changes one in a
service opens the matching `service-template` pull request alongside it.

## After every edit

Run the base loop from `write-go` (`pnpm generate:go` when an interface or a `.proto` changed,
then `pnpm format:go` and `pnpm lint:go`), then:

1. **`write-go-tests`**, with `develop-feature` for timing: focused checks and the tests the draft
   needs while drafting, full behavioral coverage after issue scope approval. Run the affected
   suites before readiness; never add a test only because a file was touched.
2. **`document-code`** for every symbol added or changed.
3. **`write-openapi`** when the REST contract changed.

## Review

Review a change against every linked section its diff touches. Apply
[Spans](../../../docs/practices/go-telemetry.md#spans) and
[Reporting errors](../../../docs/practices/go-telemetry.md#reporting-errors) to every operation the
diff adds or changes, even where the surrounding code lacks a span.

Migrate a repository that has not yet taken a convention change in a session of its own, as
[Go services](../../../docs/practices/go-services.md) requires.
