# API contracts

This page is about the contract a service offers its callers, and how it changes without breaking them. Other services, platforms and the clients each service publishes depend on every path, field, status code and field number. Each contract exists in several forms that must agree, so a change touches all of them at once. Writing each form is covered by [REST APIs](./rest-api.md), [JavaScript clients](./js-client.md) and [Protobuf](./proto.md).

## One contract, three forms

A service's REST contract has three forms: the `openapi.yaml` spec, the JavaScript client in `pkg/js/rest`, and the REST handlers. Its gRPC contract has three too: the `.proto` files, the Go client in `pkg/go` that calls the generated code, and the gRPC handlers.

Change the three forms of a contract together:

| You change            | Also update                                                          |
| --------------------- | -------------------------------------------------------------------- |
| The OpenAPI spec      | The JavaScript client's types and functions, the REST handlers       |
| The JavaScript client | The spec, to keep parity, and the handlers when the behavior changed |
| A REST handler        | The spec and the JavaScript client                                   |
| A `.proto` file       | The generated code, the gRPC handlers and the Go client              |

A pull request that updates one form without the others says why. A divergence between them is a bug.

## What breaks a caller

A change breaks a caller when code written against the old contract fails against the new one.

| REST change                                          | Why it breaks                               |
| ---------------------------------------------------- | ------------------------------------------- |
| Remove an endpoint                                   | Callers get 404                             |
| Remove or rename a required response field           | Callers read `undefined`, or fail to decode |
| Change a field's type, such as `string` to `integer` | Callers fail to decode                      |
| Change a `2xx` status code, such as 200 to 201       | Callers checking the code break             |
| Make an optional parameter required                  | Callers omitting it get 400 or 422          |
| Rename an `operationId`                              | Generators and clients using the name break |
| Remove a `$ref` component in use                     | Generated clients break                     |

| Proto change                     | Why it breaks                               |
| -------------------------------- | ------------------------------------------- |
| Remove a field                   | Callers setting it lose data without notice |
| Rename a field                   | Its JSON name and its Go accessor change    |
| Change a field's type            | Data already serialized no longer reads     |
| Rename a message                 | Every Go type derived from it is renamed    |
| Rename or renumber an enum value | Values already serialized decode wrongly    |
| Remove a service or an RPC       | Callers get `UNIMPLEMENTED`                 |

A service's client packages break their callers the same way: removing or renaming an exported symbol of `pkg/go`, or an exported TypeScript type or function of `pkg/js`, fails every caller that imports it.

These changes are safe:

| Change                                                                       | Why it is safe                                   |
| ---------------------------------------------------------------------------- | ------------------------------------------------ |
| Add an endpoint, an RPC or a message                                         | Old callers never use it                         |
| Add an optional response field, or a proto field                             | Old callers ignore unknown fields                |
| Add an optional query parameter                                              | Old callers never send it                        |
| Add an error status code                                                     | Callers already handle an unknown error          |
| Add an enum value                                                            | Old callers receive the number and can ignore it |
| Change a description, a comment or an example                                | No runtime effect                                |
| Mark a field or an operation deprecated                                      | It signals intent and fails no caller            |
| Add a header the status code requires, such as `WWW-Authenticate` or `Allow` | Callers ignore a header they do not read         |

The `lint-proto` CI job runs buf's breaking check, at the `FILE` level, against the base branch. Reviewers check the REST spec against the first table.

## Change a contract in stages

A breaking change ships in stages, so no caller ever meets it:

1. Add the new path beside the old one, which keeps working, and release it.
2. Move every consumer to the new path.
3. Remove the old path once no consumer uses it.

Only the removal breaks anything, and by then nothing uses the old path. Releases size themselves from their commits, so the removal ships in a minor with a migration guide, as [Versions](../process/versions.md) and [Releases](../process/releases.md) describe. A major is a planned initiative on its own branch, never the way to ship one break. A deprecated item is never removed in the release that deprecates it.

A published route's success code changes only in a planned major.

## Deprecate the old path

The old path names its replacement while consumers move.

- **REST:** add `deprecated: true` to the field or the operation, and name the replacement in its description. A JSDoc `@deprecated` on the client function goes with it. Neither fails a consumer's check.
- **Proto:** name the new field in the old field's comment. Add no `Deprecated:` paragraph and no `deprecated = true` option: protoc-gen-go turns either into a `Deprecated:` comment in the generated Go, where staticcheck's SA1019 fails the lint of every consumer still reading the old field.

A proto field is never renamed in place. Add a field with the new name and a new number, move the consumers, then remove the old field and reserve its number and name, as [Protobuf](./proto.md#field-numbers) shows.

## Intended breaks

Some breaks are intended, such as a change to a package never released. A reviewer then adds the `buf skip breaking` label to the pull request, and the `lint-proto` job skips buf's breaking check on it. Infra provisions the label in every repository.

`service-template` skips the check altogether. Nothing calls it, so its contract changes in place, as its migrations do.
