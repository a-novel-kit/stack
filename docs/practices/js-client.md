# JavaScript clients

This page is about the TypeScript REST client each service with a REST API publishes from `pkg/js/`. The client is the service's public JavaScript surface: platforms call the REST API through it. It mirrors the OpenAPI spec exactly and changes with the handlers, as [API contracts](./api-contracts.md) requires. Every service inherits the same layout from `service-template`, so a reader who knows one client knows them all. The browser rules that apply to any TypeScript, such as module and typing habits, are in [Frontend](./frontend.md).

## Layout and names

```text
pkg/js/
├── rest/                    # the published package
│   ├── src/
│   │   ├── index.ts         # re-exports everything: the only entry point
│   │   ├── api.ts           # the <Service>Api class
│   │   └── <domain>.ts      # one file per resource domain, such as item.ts
│   ├── package.json
│   ├── tsconfig.json        # NodeNext resolution
│   ├── tsconfig.build.json  # emits the declarations
│   └── vite.config.ts       # bundles the ES module
└── test/rest/               # the integration suite, never published
    ├── src/
    │   ├── api.test.ts      # tests of the class's own endpoints
    │   └── <domain>.test.ts # one per domain file
    ├── package.json
    └── tsconfig.json
```

Every name derives from the repository's slug, so a reader can predict them all:

| What              | Name                                                | Template                             |
| ----------------- | --------------------------------------------------- | ------------------------------------ |
| Published package | `@a-novel/<service-slug>-rest`                      | `@a-novel/service-template-rest`     |
| Test project      | `<service-slug>-rest-test-project`                  | `service-template-rest-test-project` |
| Client class      | the slug in PascalCase, without `service-`, + `Api` | `TemplateApi`                        |

Both packages are pnpm workspace members, listed in `pnpm-workspace.yaml` and in the root `package.json`'s `workspaces`. The test project declares no dependency of its own, workspace links included. The root `package.json` declares everything the tests import, the client as `workspace:*` too. Renovate's recommended preset skips every `**/test/**` path, so a version pinned in the test project never moves.

A new resource domain adds one `<domain>.ts` and one `<domain>.test.ts`. Unrelated domains never share a file. A domain file may also hold what other domains share instead of a resource: Authentication keeps its field bounds in `const.ts` and the validators built from them in `form.ts`.

## The API class

`<Service>Api` extends `RestClient` from `@a-novel-kit/nodelib-browser/http`, which owns the HTTP plumbing. The subclass adds only the system endpoints of its API version: `ping()` resolves once the service answers, and `health()` returns each dependency's state, typed with nodelib's `HealthDependency`, which the package re-exports.

```typescript
import { type HealthDependency, RestClient } from "@a-novel-kit/nodelib-browser/http";

export type { HealthDependency } from "@a-novel-kit/nodelib-browser/http";

export class TemplateApi extends RestClient {
  /** Liveness probe; resolves when the service is reachable. */
  async ping(): Promise<void> {
    await this.fetchVoid("/v0/ping");
  }
  // …
}
```

The constructor takes the base URL, without a trailing slash, and an optional `fetcher`. A server-side caller passes a `fetcher` that wraps `fetch` to add its service token or a deadline. `RestClient` sends every request through these methods, each taking a path under the base URL:

| Method          | Returns                                                   |
| --------------- | --------------------------------------------------------- |
| `fetch`         | the JSON body, decoded through the Zod schema it is given |
| `fetchVoid`     | nothing: it discards the body                             |
| `fetchBlob`     | the body as a `Blob`                                      |
| `fetchResponse` | the `Response`, whatever its status                       |

The first three throw an `HttpError` on a status outside 2xx. A resource endpoint always becomes a function in a domain file, never a new method on the class.

The client's `package.json` sets its `@a-novel-kit/nodelib-browser` peer to `^2.13.0`, the first release with `RestClient`. A client that needs a later nodelib feature narrows its peer to the first release that has it, since Renovate never narrows a peer range.

## Domain files

A domain file exports a Zod schema for each request and response shape, the type inferred from it, and one async function per endpoint. Each function takes the client as its first argument and is named `<domain><Verb>`, such as `itemCreate` or `tokenRefresh`:

```typescript
/** Parses an Item as returned by the service, coercing the timestamp strings to Date. */
export const ItemSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string().optional(),
  createdAt: z.iso.datetime().transform((value) => new Date(value)),
  updatedAt: z.iso.datetime().transform((value) => new Date(value)),
});

/** An Item resource held by the template service. */
export type Item = z.infer<typeof ItemSchema>;

/** Fetches a single Item by ID. */
export async function itemGet(api: TemplateApi, id: string): Promise<Item> {
  const params = new URLSearchParams({ id });
  return await api.fetch(`/v0/item?${params.toString()}`, ItemSchema, { method: "GET" });
}
```

- **Validate every response.** Pass the response schema to `api.fetch`. A paged list passes a page schema, which holds `z.array(ItemSchema)` beside the total. Leave the schema out only where the service defines no shape, such as the healthcheck map.
- **Build query strings with `URLSearchParams`**, never by interpolating values into the URL.
- **Let `RestClient` write the headers.** Pass `accessToken` to send the bearer token, and `json` to send a JSON body with its `Content-Type`. A request without a body sends no `Content-Type`. A call with another content type, such as a form-encoded OAuth request, passes its own `headers` beside `accessToken`, and `body` carries a body that is not JSON, such as form data or a blob. The deprecated `HTTP_HEADERS` and a hand-written `Authorization` header stay out.
- **Call the client's methods, never the global `fetch`.** A direct call skips the base URL, the validation and the error handling.

```typescript
return await api.fetch("/resource", ResourceSchema, {
  method: "PUT",
  accessToken,
  json: request,
});
```

## Exports and modules

`index.ts` re-exports every domain file and `api.ts`. It is the package's single public surface: consumers and tests import from the package root, never from a file inside it. A new domain file needs its line here, or consumers never see it.

```typescript
export * from "./api.js";
export * from "./item.js";
```

Every relative import and re-export carries `.js`, as `import type { TemplateApi } from "./api.js"`. The client's `tsconfig.json` sets `module` and `moduleResolution` to `NodeNext`, so a missing extension fails the typecheck. The declarations keep those specifiers, and a consumer on `nodenext` resolution follows them. Under `Bundler` resolution, an extensionless `export * from "./api"` type-checks in the client and exports nothing to that consumer.

## Build

`vite.config.ts` is one call to nodelib's `ViteLibrary`:

```typescript
import manifest from "./package.json" with { type: "json" };

import { ViteLibrary } from "@a-novel-kit/nodelib-config/vite-library";

export default ViteLibrary(import.meta.dirname, { src: "src/index.ts" }, manifest);
```

It keeps every dependency and peer out of the bundle, subpath imports included. Rollup matches a plain `external` list by exact specifier, so a list of package names bundles `@a-novel-kit/nodelib-browser/http` while it excludes `@a-novel-kit/nodelib-browser`. The client then carries a stale copy of the peer's classes, and `instanceof` checks and new fields drift from the consumer's version.

## TypeScript and JSDoc

- Strict mode is on, and no type is `any`. A field whose members the service leaves open, such as the algorithm-specific members of a key, is `[key: string]: unknown`.
- Infer a domain type from its schema with `z.infer`. The schema validates the response, so a hand-written type drifts from it.
- Import a type used only as a type with `import type`.
- Shape domain objects with `type`. A closed set of server values can be an `enum`, so consumers get named members, as Authentication's `Role` and `Lang`.
- The package is ES modules only, targets ESNext, and ships no polyfill.

Every exported type, class, method and function has a JSDoc comment. Other services read these tooltips before anything else. Open with a summary sentence, describe each parameter that is not obvious, and name the HTTP status that makes the function throw when one does. Leave out what the signature already says.

```typescript
/**
 * Lists a page of Items newest first, with their total. The server sends 20 at most when limit is
 * omitted. Raise offset by the page size to read the next page.
 */
export async function itemList(api: TemplateApi, limit?: number, offset?: number): Promise<ItemPage>;
```

## Integration tests

The test project holds integration tests against a running service, with no unit test and no mock: they prove the real HTTP contract. Run them with the CLI, which starts the service's test stack and sets `REST_URL`:

```bash
a-novel test --type=pnpm -y
```

Vitest run alone starts nothing, so every test fails on an unset `REST_URL`. [Compose](./compose.md#test-envs) describes the stack it starts.

Each test file mirrors a library file, `rest/src/item.ts` by `test/rest/src/item.test.ts`, and holds one `describe` per exported function or method. Test names are plain sentences of the observable behavior:

```typescript
import { describe, expect, it } from "vitest";

import { expectStatus } from "@a-novel-kit/nodelib-test/http";
import { TemplateApi, itemCreate, itemDelete, itemGet } from "@a-novel/service-template-rest";

const api = new TemplateApi(process.env.REST_URL!);

describe("itemGet", () => {
  it("retrieves an existing item", async () => {
    const created = await itemCreate(api, "item to get");

    const item = await itemGet(api, created.id);
    expect(item.id).toBe(created.id);

    await itemDelete(api, created.id);
  });

  it("returns 400 for invalid ID format", async () => {
    await expectStatus(itemGet(api, "not-a-uuid"), 400);
  });
});
```

- **Import from the published name**, never a relative path, so the tests use the surface a consumer gets. The root `vitest.config.ts` aliases that name to `pkg/js/rest/src/index`, so no build runs first.
- **Build the client from `process.env.REST_URL!`.** Never write a URL, a port or a base path.
- **Create what a test reads, then delete it.** The suite leaves the service as it found it and passes in any order. Every ID comes from a record the test created or listed. The only literal IDs are the malformed and the absent ones that assert 400 and 404.
- **Data the API cannot create comes from the stack.** A service whose records come from a job runs that job in its test stack, from fixtures in its own configuration. Read that configuration to learn which values exist.
- **Assert an HTTP error with `expectStatus`**, never with `try`/`catch` and a manual status check.
- **Assert that a list holds records before looping over it.** `expect(items.length).toBeGreaterThan(0)` fails when the stack seeded nothing, where an early `return` on an empty list skips every assertion.

Cover, for each exported function, the happy path, each documented error (400 for a malformed request, 422 for an invalid one, 404), and each optional parameter that changes the result, once absent and once set. Test what goes in, what comes out and which errors surface, never the URL or the header names.

## Test helpers shared across repositories

A service whose test helpers other repositories need publishes them as a third package, `pkg/js/rest-test/`, named `@a-novel/<service-slug>-rest-test`. Helpers only its own suite uses stay beside its tests. Authentication publishes one, which signs callers in for every suite that needs it, as its [contributing guide](https://github.com/a-novel/service-authentication/blob/master/CONTRIBUTING.md) describes.

nodelib reads Mailpit for any suite: `@a-novel-kit/nodelib-test/mailpit` exports `searchMail`, which reads once so the test polls it with `vi.waitFor`, and `mailLinks`.

## Checks

```bash
pnpm sync                     # build the client, then reinstall
pnpm lint:js                  # Prettier, tsc, ESLint, then the spec
a-novel test --type=pnpm -y   # the integration suite
```

`lint:js` runs `prettier --check`, the typechecks of the root, the client and the test project, ESLint, then `lint:openapi`. The test project's typecheck reads the client's declarations from its build in `dist/`, which git ignores. `pnpm sync` rebuilds them first: without it, a fresh clone fails the check, and an edited client is checked as it was at its last build. Run `lint:js` before the heavier integration suite, and fix what Prettier reports with `pnpm format:js`.

## Review checklist

- Paths, query names, field names and methods match the spec.
- A new domain file has its `export *` line in `index.ts`, and every relative specifier ends in `.js`.
- Every response the service defines passes through a Zod schema, and types come from `z.infer`.
- Requests go through the client's methods, with `accessToken` and `json` instead of hand-written headers or `JSON.stringify`.
- `vite.config.ts` calls `ViteLibrary`.
- Every export has JSDoc, and no type is `any`.
- Tests import the package by name, create their own data, assert errors with `expectStatus`, and check a list is not empty before looping.
