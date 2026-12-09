# Protobuf

This page is about a service's private gRPC API, which protobuf files define and buf builds. The generated Go code gives the handlers their server interfaces and `pkg/go` its client, and the comments become the gRPC half of the API reference the service publishes. A field number, once released, is permanent: callers encode data with it. [API contracts](./api-contracts.md) covers changing a contract without breaking them.

## Layout and packages

```text
internal/models/proto/              # buf module root
  anovel/<svc>/v<N>/                # sources of package anovel.<svc>.v<N>
    <entity>_<operation>.proto      # one RPC: its service and messages
    <entity>.proto                  # shared messages and enums, no service

internal/handlers/protogen/         # generated Go, never edited
  anovel/<svc>/v<N>/
    <entity>_<operation>.pb.go      # message types
    <entity>_<operation>_grpc.pb.go # client and server interfaces
```

Each `.proto` file declares the package its directory names: the files under `anovel/template/v0/` declare `package anovel.template.v0;`. `<svc>` is the service's name without its `service-` prefix or dashes, and `v<N>` is its API's major: `v0` for the template and GenAI, `v2` for JSON Keys. buf's `STANDARD` lint checks the match.

`pnpm generate:go` deletes `internal/handlers/protogen/` and generates it again, so hand-written code never goes there.

## Files and names

A file that defines a `service` holds that one service and its request and response messages. A message or an enum that several services share gets a file of its own, with no service, imported by its path from the module root: `import "anovel/template/v0/item.proto";`.

```text
anovel/template/v0/
  item_get.proto    → ItemGetService, ItemGetRequest, ItemGetResponse
  item_list.proto   → ItemListService, ItemListRequest, ItemListResponse
  status.proto      → StatusService, StatusRequest, StatusResponse,
                      DependencyHealth, DependencyStatus
  item.proto        → Item, shared
```

| Element          | Convention                    | Example                |
| ---------------- | ----------------------------- | ---------------------- |
| Service          | `<Entity><Operation>Service`  | `JwkGetService`        |
| RPC              | `<Entity><Operation>`         | `JwkGet`, `ClaimsSign` |
| Request message  | `<Entity><Operation>Request`  | `JwkGetRequest`        |
| Response message | `<Entity><Operation>Response` | `JwkGetResponse`       |

The RPC takes the name of the Go operation it serves. Messages use PascalCase, and fields use snake_case, which the generator turns into getters such as `GetKeyOps()` for `key_ops`.

An enum's values use SCREAMING_SNAKE_CASE, prefixed with the type's name, and start at 0 with an `_UNSPECIFIED` value. proto3 reads an unset enum as 0, so 0 must mean "not set", never a real value:

```proto
enum DependencyStatus {
  // DEPENDENCY_STATUS_UNSPECIFIED means the status has not yet been assessed, or the assessment failed.
  DEPENDENCY_STATUS_UNSPECIFIED = 0;
  // DEPENDENCY_STATUS_UP means the dependency was successfully pinged and should serve normally.
  DEPENDENCY_STATUS_UP = 1;
  // DEPENDENCY_STATUS_DOWN means the dependency was reached but did not report a healthy status.
  DEPENDENCY_STATUS_DOWN = 2;
}
```

## Comments are the API reference

Document every service, RPC, message, field and enum value, with `//` comments right above the element. The API reference shows them to every team that calls the service. An RPC's comment names the status codes it returns:

```proto
// ItemGetService retrieves a single item by its ID.
service ItemGetService {
  // Returns the item with the given ID. Returns INVALID_ARGUMENT for a malformed ID, and NOT_FOUND
  // when no item has it.
  rpc ItemGet(ItemGetRequest) returns (ItemGetResponse);
}

// ItemGetRequest identifies the item to retrieve.
message ItemGetRequest {
  // ID of the item to retrieve, formatted as a UUID.
  string id = 1;
}
```

[Code comments](./code-comments.md) holds the craft of writing them.

## Field numbers

Field numbers are part of the binary encoding, so they never change and are never reused:

- Number fields from 1, in sequence. proto3 reads 0 as unset.
- Numbers 1 to 15 take one byte, and 16 to 2047 take two. Keep the low ones for the fields sent most.
- A new field with an unused number is always safe.
- A removed field leaves its number and its name reserved. A reused number makes a caller still sending the old field fill the new one.

```proto
message JwkGetRequest {
  reserved 2;
  reserved "legacy_field";
  string id = 1;
}
```

## Types

Prefer protobuf's well-known types for common shapes:

| Value                     | Import                            | Type                          |
| ------------------------- | --------------------------------- | ----------------------------- |
| Arbitrary payload         | `google/protobuf/any.proto`       | `google.protobuf.Any`         |
| Instant                   | `google/protobuf/timestamp.proto` | `google.protobuf.Timestamp`   |
| Length of time            | `google/protobuf/duration.proto`  | `google.protobuf.Duration`    |
| Optional primitive        | `google/protobuf/wrappers.proto`  | `google.protobuf.StringValue` |
| Empty request or response | `google/protobuf/empty.proto`     | `google.protobuf.Empty`       |

Carry an instant as a `Timestamp` and a length of time as a `Duration`. Both keep nanosecond precision, and the generated Go reads them with `AsTime()` and `AsDuration()`, so no caller parses an RFC 3339 string or scales a number of seconds. A `Duration` carries its unit, so its field name takes none: `oldest_pending_age`, never `oldest_pending_age_seconds`.

## Proto in Go

The generated types belong to the handler layer. `core`, `dao` and `config` never import `internal/handlers/protogen`: the handlers convert between proto types and the core's own, as [Go services](./go-services.md) describes.

Go code imports the generated package under the alias `<svc>v<N>`:

```go
templatev0 "github.com/a-novel/service-template/internal/handlers/protogen/anovel/template/v0"
```

The alias names the package after its service, since the template's generated package is named `v0`. JSON Keys' generated package is already named `jsonkeysv2`, and imports under that name.

| Proto element            | Generated Go                                    | Used in                                  |
| ------------------------ | ----------------------------------------------- | ---------------------------------------- |
| `service ItemGetService` | `templatev0.UnimplementedItemGetServiceServer`  | embedded in the handler                  |
| `service ItemGetService` | `templatev0.ItemGetServiceClient`               | `pkg/go/client.go`                       |
| `service ItemGetService` | `templatev0.RegisterItemGetServiceServer`       | `cmd/grpc/main.go`                       |
| `message ItemGetRequest` | `templatev0.ItemGetRequest`                     | the handler, converted to a core request |
| `enum DependencyStatus`  | `templatev0.DependencyStatus` and its constants | the handler only                         |

An empty `repeated` field arrives in Go as a nil slice. Read fields through their getters, such as `GetItems()`, which are safe on a nil message.

## Regenerate after every change

Run these in order after any `.proto` change:

```bash
pnpm format:proto   # buf format, then buf dep update
pnpm lint:proto     # buf lint
pnpm generate:go    # regenerate protogen/ and the mocks
pnpm format:go      # go mod tidy, golangci-lint --fix
pnpm lint:go        # golangci-lint
```

`format:proto` comes before `generate:go`, since the generated code reflects the formatted source. Update the handlers that use the changed types before `format:go` and `lint:go`.

A comment change regenerates too. protoc-gen-go copies the comments into the generated Go, so rewording a field's doc changes `protogen/` as surely as adding a field. The `generated-go` CI job regenerates the code and fails on any difference. Commit the generated files with the change that caused them.

## Add an RPC

1. Create `internal/models/proto/anovel/<svc>/v<N>/<entity>_<operation>.proto` with its package, its service and its two messages.
2. Run `pnpm format:proto` and `pnpm lint:proto`, and fix what they report.
3. Run `pnpm generate:go`.
4. Create the handler in `internal/handlers/grpc.<entity><Operation>.go`. It embeds `<svc>v<N>.Unimplemented<Service>Server`, declares the service interface it calls, and implements the RPC.
5. Run `pnpm generate:go` again, which generates the mock of the new interface.
6. Register the handler in `cmd/grpc/main.go` with `<svc>v<N>.Register<Service>Server(server, handler)`.
7. Write the handler's tests, then run `pnpm format:go`, `pnpm lint:go` and `a-novel test -y`.

## The toolchain

buf builds the protos from its `version: v2` configuration. It is pinned in its own `buf.mod`, like every Go tool (see [Go](./go.md)), and runs as `go tool -modfile=buf.mod buf`. The generated code links `google.golang.org/protobuf`, which stays a direct requirement of the service, while buf's own dependency graph stays out of the module the service ships.

`buf.yaml` sets the module, the `STANDARD` lint rules and the `FILE` breaking rules:

```yaml
version: v2
modules:
  - path: internal/models/proto
lint:
  use:
    - STANDARD
  except:
    - PACKAGE_VERSION_SUFFIX
breaking:
  use:
    - FILE
```

`PACKAGE_VERSION_SUFFIX` requires `v1` or above, so the services with a `v0` package, the template and GenAI, except it. JSON Keys declares `anovel.jsonkeys.v2` and keeps the rule.

`buf.gen.yaml` generates the Go code in managed mode, which writes each file's `go_package` from a prefix and the file's directory. A `.proto` file therefore declares no `option go_package`:

```yaml
version: v2
managed:
  enabled: true
  override:
    - file_option: go_package_prefix
      value: github.com/a-novel/service-template/internal/handlers/protogen
plugins:
  - remote: buf.build/protocolbuffers/go
    out: internal/handlers/protogen
    opt: paths=source_relative
  - remote: buf.build/grpc/go
    out: internal/handlers/protogen
    opt:
      - paths=source_relative
inputs:
  - directory: internal/models/proto
```

`buf.gen.docs.yaml` converts the protos into the gRPC document of the API reference. The `publish-docs` CI job runs it on `master` and deploys the result, which is never committed. The converter describes Connect-style HTTP calls that a grpc-go server does not answer, so `openapi.html` hides test requests and code samples for that document.

The `lint-proto` CI job runs buf's lint and, on a pull request, its breaking check against the base branch.

## Review checklist

- Each file declares the package its directory names, and none sets `go_package`.
- One service per file, named `<Entity><Operation>Service`, with snake_case fields.
- Every enum starts with `_UNSPECIFIED = 0`.
- Every element has a comment, and every RPC names its status codes.
- No field number changed or was reused. A removed field is reserved, and a rename is a new field.
- Instants are `Timestamp` and lengths of time are `Duration`.
- No `core` or `dao` package imports `protogen`.
- The generated code is regenerated and committed, and `pnpm lint:proto` passes.
