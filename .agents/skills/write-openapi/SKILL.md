---
name: write-openapi
description: >
  Write or review openapi.yaml for public REST APIs: endpoints, parameters, schemas, responses,
  examples, and contract compatibility. Internal gRPC contracts use write-proto.
---

# OpenAPI Specification Skill

`openapi.yaml` is the public contract of a service's REST API, and every name and status code in it
is a commitment once published. The developer guide holds every convention; this skill routes you to
it and adds the agent's process.

## Read first

| When you                                             | Read                                                                                                                                                                                                                                                                                  |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Document an endpoint, a parameter or a response      | [The spec describes the handler](../../../docs/practices/rest-api.md#the-spec-describes-the-handler), [Documentation](../../../docs/practices/rest-api.md#documentation)                                                                                                              |
| Add a path, an operation, a schema or a component    | [The spec file](../../../docs/practices/rest-api.md#the-spec-file), [Paths and names](../../../docs/practices/rest-api.md#paths-and-names)                                                                                                                                            |
| Choose a status code or its headers                  | [Status codes](../../../docs/practices/rest-api.md#status-codes)                                                                                                                                                                                                                      |
| Document errors or a rate limit                      | [Errors and rate limits](../../../docs/practices/rest-api.md#errors-and-rate-limits)                                                                                                                                                                                                  |
| Write nulls, constants, examples or open objects     | [JSON Schema rules](../../../docs/practices/rest-api.md#json-schema-rules)                                                                                                                                                                                                            |
| Run the checks or change `redocly.yaml`              | [Checks](../../../docs/practices/rest-api.md#checks)                                                                                                                                                                                                                                  |
| Change, rename, deprecate or remove a field or route | [What breaks a caller](../../../docs/practices/api-contracts.md#what-breaks-a-caller), [Change a contract in stages](../../../docs/practices/api-contracts.md#change-a-contract-in-stages), [Deprecate the old path](../../../docs/practices/api-contracts.md#deprecate-the-old-path) |
| Keep the spec, client and handlers in step           | [One contract, three forms](../../../docs/practices/api-contracts.md#one-contract-three-forms)                                                                                                                                                                                        |
| Document JSON Keys' usages                           | `app/service-json-keys/CONTRIBUTING.md`                                                                                                                                                                                                                                               |
| Review a spec change                                 | [Review checklist](../../../docs/practices/rest-api.md#review-checklist)                                                                                                                                                                                                              |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Before you edit

Read the whole spec, and the Go handler of every endpoint you are about to change. The spec records
what the server returns, never what you expect it to return: trace each status code and field to the
handler path that produces it.

## After every edit

Run `pnpm format`, then `pnpm lint:openapi`, and never report a change that fails it. Load
`write-js-package` and update the client in `pkg/js/rest/src/` in the same change, then run
`pnpm sync` and `pnpm lint:typecheck`, as [Checks](../../../docs/practices/js-client.md#checks)
explains.
