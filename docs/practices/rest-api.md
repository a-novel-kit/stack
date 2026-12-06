# REST APIs

This page is about a service's REST API and the spec that describes it. Each service with a REST API describes it in one OpenAPI 3.1 file, `openapi.yaml`, at the root of its repository. The spec becomes the REST half of the API reference the service publishes on GitHub Pages, and the [JavaScript client](./js-client.md) mirrors it. Every name and status code in it is a commitment to callers, as [API contracts](./api-contracts.md) explains.

## The spec describes the handler

The spec records what the handlers do. It never decides what they should do:

- Each status code in a response list matches a path in the handler that returns it. A handler that never returns 422 documents no 422.
- Each field of a response schema matches a field the handler serializes. Check the JSON tags on the Go struct.
- A parameter is `required: true` only when the handler refuses a request without it: 400 when the decoder refuses it, 422 when validation does.
- Example values are real ones. A parameter that takes a known set of identifiers shows values the server accepts, read from its configuration.

When the spec and a handler disagree, fix the one that is wrong, in the same change.

## The spec file

Everything lives in `openapi.yaml`. Reusable parts sit under `components` and are referenced with `$ref`:

```yaml
$ref: "#/components/schemas/jwk"
$ref: "#/components/responses/notFound"
$ref: "#/components/parameters/jwkID"
```

`info.version` follows the package version. The release stamps it through the `prepublish:doc:openapi` script, which runs `a-novel publish stamp`, so never edit it by hand.

## Paths and names

| Element                         | Convention                                            | Examples                                           |
| ------------------------------- | ----------------------------------------------------- | -------------------------------------------------- |
| Path                            | `/v<major>/<resource>`, lowercase kebab-case segments | `/v2/jwks`, `/v0/items`, `/v2/short-code/register` |
| `operationId`                   | camelCase `<entity><Operation>`, unique in the spec   | `jwkList`, `itemGet`, `ping`                       |
| Schema, response, parameter key | camelCase; an initialism keeps its capitals           | `jwk`, `jwkID`, `healthStatus`, `notFound`         |
| Query parameter `name`          | snake_case, as the handler reads it                   | `id`, `client_id`, `redirect_uri`                  |
| Tag                             | camelCase, one per resource                           | `health`, `jwk`, `apiKey`                          |

A generator names a function after its `operationId`, so treat one like a function name: renaming it breaks callers. A spec with more than two tags declares them at the top level, under `tags:`, each with a description.

## Status codes

Pick each code by its [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110#name-status-codes) meaning, and send the headers that meaning requires. Handlers, platform routes and specs all follow this table:

| Outcome                                     | Code          | Required headers                      |
| ------------------------------------------- | ------------- | ------------------------------------- |
| A read, or an action that returns a body    | `200`         |                                       |
| Created an addressable resource             | `201`         | `Location` naming it                  |
| Accepted work that finishes later           | `202`         | `Location` of a status resource       |
| Succeeded with nothing to return            | `204`         | no body                               |
| Conditional `GET` on an unchanged resource  | `304`         | the `ETag` and `Cache-Control` of 200 |
| Redirect after a `POST` (POST/redirect/GET) | `303`         | `Location`                            |
| Moved, temporarily or for good, method kept | `307` / `308` | `Location`                            |
| Request that fails to decode                | `400`         |                                       |
| Missing or invalid credentials              | `401`         | `WWW-Authenticate`                    |
| Authenticated but not allowed               | `403`         |                                       |
| Method not served on this path              | `405`         | `Allow`                               |
| Write conflicts with the current state      | `409`         |                                       |
| `If-Match` or `If-Unmodified-Since` failed  | `412`         |                                       |
| Request decodes but fails validation        | `422`         |                                       |
| Rate limited                                | `429`         | `Retry-After`                         |

- **Redirect with `303`, `307` or `308`.** On `301` or `302`, a client may turn a redirected `POST` into a `GET`, so the method depends on the client. A redirect answering a request that carried credentials uses `303`, since `307` posts them again ([RFC 9700 §4.12](https://www.rfc-editor.org/rfc/rfc9700#section-4.12)).
- **Another user's resource is `404`.** A `403` confirms that the resource exists.
- **Cache what is public and stable.** A public read that changes rarely, such as a JWKS, sends `Cache-Control` and an `ETag`, and answers `If-None-Match` with `304`. Go's `http.ServeContent` handles the conditional part once the `ETag` header is set.
- **`1xx` comes from the stack.** Go's server sends `100 Continue` itself when a handler first reads a body sent with `Expect: 100-continue`, so never write it by hand. `103 Early Hints` suits an HTML page whose critical assets are known before its body. Confirm that the load balancer forwards it first.

## Errors and rate limits

An operation lists a 4xx only for a condition its handler checks and returns. Everything else falls to its `default` response, which every operation has, for internal errors and the unexpected:

```yaml
responses:
  "200":
    $ref: "#/components/responses/item"
  "400":
    $ref: "#/components/responses/badRequest" # the handler decodes input
  "404":
    $ref: "#/components/responses/notFound" # the handler returns 404
  "422":
    $ref: "#/components/responses/unprocessableEntity" # validation runs
  default:
    $ref: "#/components/responses/internalError"
```

Every response is a component under `components/responses`, referenced from each operation, never written inline.

A rate limit is such a checked path. Every limited route references the one `tooManyRequests` component: `429` with an integer `Retry-After` header. Only the liveness ping, which no limit covers, leaves it out. A route with a strict limit states its numbers in its description, so clients can pace themselves.

## Documentation

Every element carries a description. The API reference shows them to every team that calls the service.

| Element                  | Required                                                   |
| ------------------------ | ---------------------------------------------------------- |
| `info.description`       | Markdown on several lines: the service's purpose and scope |
| Each operation           | `summary` and `description`                                |
| Each parameter           | A `description` of what the value controls                 |
| Each response            | A `description`. One sentence fits an error response.      |
| Each schema and property | A `description`                                            |

A `summary` is one sentence without markdown, shown in navigation. A `description` takes markdown and carries the behavior, caveats and edge cases, written as a YAML block scalar (`|`) when it spans lines. A property with a known range of values shows `examples`.

## JSON Schema rules

OpenAPI 3.1 follows JSON Schema 2020-12, which changes a few habits from 3.0:

- **A nullable value is a type union**, `type: [string, "null"]`. `nullable: true` is a 3.0 keyword.
- **One allowed value is a `const`**, as `const: sig`. Use `enum` from two values up.
- **Examples go in `examples`.** A full request or response body takes named examples at the media-type level, which the reference renders side by side. A parameter or a property takes the schema-level `examples` array. The singular `example` is the 3.0 form.

  ```yaml
  content:
    application/json:
      schema:
        $ref: "#/components/schemas/healthReport"
      examples:
        healthy:
          value: { "client:postgres": { "status": "up" } }
  ```

- **`additionalProperties` is explicit on every top-level schema.** Set `false` on a closed object, and `true` on one that carries open members, such as the algorithm-specific fields of a `jwk`. A generator reads its absence as ambiguous.
- **A map with dynamic keys types its values.** Give `additionalProperties` the value's schema, and list the keys that are always present under `properties` and `required`. On such a map, `additionalProperties: true` reads as `any` to generators.

  ```yaml
  healthReport:
    type: object
    required: ["client:postgres"]
    additionalProperties:
      $ref: "#/components/schemas/healthStatus"
    properties:
      "client:postgres":
        $ref: "#/components/schemas/healthStatus"
  ```

## Checks

`pnpm format` formats the spec with Prettier, and `pnpm lint:openapi` validates it with Redocly. `lint:openapi` runs inside `pnpm lint:js`, which the `lint-js` CI job runs. A spec never ships with a Redocly error.

A `redocly.yaml` at the root extends the `recommended` ruleset. Every intentional exception in it carries a comment saying why. The liveness ping answers no 4xx, so a spec whose ping documents none turns `operation-4xx-response` off:

```yaml
extends: [recommended]

rules:
  # /v0/ping accepts no input and skips the rate limit, so it answers no 4xx.
  operation-4xx-response: off
```

Never add a 4xx the handler cannot return to silence the warning: the spec then describes behavior the server lacks.

## Review checklist

- Every status code and field matches the handler, and the JavaScript client changed with the spec.
- Paths carry the API's major, and no `operationId` was renamed.
- No existing parameter became required.
- Responses are components, each operation has `default`, and limited routes reference `tooManyRequests`.
- Nulls are type unions, single values are `const`, examples use `examples`, and every top-level schema states `additionalProperties`.
- `info.version` is untouched, and `pnpm lint:openapi` passes.
