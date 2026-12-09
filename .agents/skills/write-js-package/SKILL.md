---
name: write-js-package
description: >
  Write or review service JavaScript/TypeScript REST clients under pkg/js, including exports,
  package/build configuration, and integration tests. Also load write-frontend.
---

# JS Package Writing Skill

Each service with a REST API publishes a TypeScript REST client from `pkg/js/`, which mirrors its
OpenAPI spec. The developer guide holds every convention; this skill routes you to it and adds the
agent's process.

## Read first

| When you                                           | Read                                                                                                                                                                  |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Add a package, a domain file or a dependency       | [Layout and names](../../../docs/practices/js-client.md#layout-and-names)                                                                                             |
| Change the `<Service>Api` class or its peer range  | [The API class](../../../docs/practices/js-client.md#the-api-class)                                                                                                   |
| Add or change an endpoint function or a schema     | [Domain files](../../../docs/practices/js-client.md#domain-files), [TypeScript and JSDoc](../../../docs/practices/js-client.md#typescript-and-jsdoc)                  |
| Export a file or change module resolution          | [Exports and modules](../../../docs/practices/js-client.md#exports-and-modules)                                                                                       |
| Change `vite.config.ts` or the build               | [Build](../../../docs/practices/js-client.md#build)                                                                                                                   |
| Write or change integration tests                  | [Integration tests](../../../docs/practices/js-client.md#integration-tests)                                                                                           |
| Share test helpers with other repositories         | [Test helpers shared across repositories](../../../docs/practices/js-client.md#test-helpers-shared-across-repositories), `app/service-authentication/CONTRIBUTING.md` |
| Keep the client in step with the spec and handlers | [One contract, three forms](../../../docs/practices/api-contracts.md#one-contract-three-forms)                                                                        |
| Run the checks                                     | [Checks](../../../docs/practices/js-client.md#checks)                                                                                                                 |
| Review a client change                             | [Review checklist](../../../docs/practices/js-client.md#review-checklist)                                                                                             |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Before you edit

Read the file you change, and the spec (`openapi.yaml`) for every endpoint you touch. Every service
is scaffolded from `service-template` with the same layout, so follow the patterns you find rather
than inventing a local variant.

## After every edit

Run `pnpm sync`, then `pnpm lint:js`, so type errors surface before the heavier suite, and fix
Prettier findings with `pnpm format:js`. Then run `a-novel test --type=pnpm -y`
(`use-a-novel-cli`), never vitest alone, before you report the work done. A change to the spec or
the handlers loads `write-openapi` for the other forms of the contract.
