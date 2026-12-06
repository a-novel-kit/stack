---
name: write-proto
description: >
  Write or review Protobuf messages, RPCs, types, and enums with buf and compatibility checks. Load
  for any .proto change; public REST specifications use write-openapi.
---

# Protobuf Writing Skill

Proto definitions are the contract between gRPC producers and consumers, and a released field
number is permanent. The developer guide holds every convention; this skill routes you to it and adds
the agent's process.

## Read first

| When you                                        | Read                                                                                                                                                                                           |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Create or move a `.proto` file                  | [Layout and packages](../../../docs/practices/proto.md#layout-and-packages), [Files and names](../../../docs/practices/proto.md#files-and-names)                                               |
| Document a service, RPC, message, field or enum | [Comments are the API reference](../../../docs/practices/proto.md#comments-are-the-api-reference)                                                                                              |
| Add, remove or renumber a field                 | [Field numbers](../../../docs/practices/proto.md#field-numbers), [What breaks a caller](../../../docs/practices/api-contracts.md#what-breaks-a-caller)                                         |
| Choose a field's type                           | [Types](../../../docs/practices/proto.md#types)                                                                                                                                                |
| Use the generated code in Go                    | [Proto in Go](../../../docs/practices/proto.md#proto-in-go)                                                                                                                                    |
| Regenerate after a change                       | [Regenerate after every change](../../../docs/practices/proto.md#regenerate-after-every-change)                                                                                                |
| Add an RPC                                      | [Add an RPC](../../../docs/practices/proto.md#add-an-rpc)                                                                                                                                      |
| Change `buf.yaml`, `buf.gen.yaml` or the docs   | [The toolchain](../../../docs/practices/proto.md#the-toolchain)                                                                                                                                |
| Rename, deprecate or remove a field or an RPC   | [Change a contract in stages](../../../docs/practices/api-contracts.md#change-a-contract-in-stages), [Deprecate the old path](../../../docs/practices/api-contracts.md#deprecate-the-old-path) |
| Make an intended break                          | [Intended breaks](../../../docs/practices/api-contracts.md#intended-breaks)                                                                                                                    |
| Review a `.proto` change                        | [Review checklist](../../../docs/practices/proto.md#review-checklist)                                                                                                                          |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Before you edit

Read the proto file and every file it imports, `buf.yaml` and `buf.gen.yaml`, and the generated Go
under `internal/handlers/protogen/anovel/<svc>/v<N>/` to see what callers depend on today. Before a
removal or a rename, find every consumer of the message or RPC in both organizations, as
`manage-versions` describes.

## After every edit

Run the regeneration sequence in its order, a comment-only edit included, then update the handlers
that use the changed types. Load `document-code` for every `.proto` file you created or changed, and
for each new handler file: proto comments are the public API reference, so the change is not done
until they are accurate. Load `write-go-tests` for a new or changed handler. Finish with
`pnpm format:go`, `pnpm lint:go` and `a-novel test --type=go -y`.

An intended break needs the `buf skip breaking` label, which a reviewer adds: name it in the pull
request and leave the label to them.
