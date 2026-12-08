---
name: write-go-tests
description: >
  Write or modify Go tests in services or shared libraries. Own table-driven cases, generated
  mocks, assertions, fixtures, parallelism, and coverage; pair with write-go and the repo-kind
  skill.
---

# Go Test Conventions

Go tests across every a-novel and a-novel-kit repository, services and shared libraries alike.
Load it alongside `write-go` and the repo-kind skill, `write-go-service` or `write-go-kit`.

## Read first

| When you                                                  | Read                                                                                                                                                                                                                         |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Decide what to test, or whether a test may go             | [What to test](../../../docs/practices/go-testing.md#what-to-test)                                                                                                                                                           |
| Run tests                                                 | [Run the tests](../../../docs/practices/go-testing.md#run-the-tests)                                                                                                                                                         |
| Name a test file, function, package or sub-test           | [Files, packages and names](../../../docs/practices/go-testing.md#files-packages-and-names)                                                                                                                                  |
| Write or review a test body                               | [Table-driven tests](../../../docs/practices/go-testing.md#table-driven-tests), [Assertions and context](../../../docs/practices/go-testing.md#assertions-and-context), [Mocks](../../../docs/practices/go-testing.md#mocks) |
| Add or change a helper, a fixture or test data            | [Helpers and fixtures](../../../docs/practices/go-testing.md#helpers-and-fixtures)                                                                                                                                           |
| Test a service layer, its wiring or its client            | [Service tests by layer](../../../docs/practices/go-testing.md#service-tests-by-layer)                                                                                                                                       |
| Test a kit library                                        | [Library tests](../../../docs/practices/go-testing.md#library-tests)                                                                                                                                                         |
| Test concurrent code, a subprocess, or a map-order result | [Concurrency, subprocess and ordering tests](../../../docs/practices/go-testing.md#deep-dive-concurrency-subprocess-and-ordering-tests)                                                                                      |
| Make a test parallel, or review a `nolint` directive      | [Table-driven tests](../../../docs/practices/go-testing.md#table-driven-tests), [Parallel test pitfalls](../../../docs/practices/go-testing.md#deep-dive-parallel-test-pitfalls)                                             |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Before writing a test

Read the existing tests of the package and follow their pattern exactly. Read the production code
under test too: never guess at behavior or signatures.

Look up `testify`, `httptest`, `mockery` or any other helper in its official docs and real usage
before writing, above all for mock assertions (`EXPECT`, `.Once()`, `mock.MatchedBy`) and JSON
comparison. A misuse yields silent false positives.

## Timing and validation

Load [develop-feature](../develop-feature/SKILL.md). Write only essential tests during drafting and
issue review; expand to the full relevant regression suite after scope approval, without a 100%
target or a test quota per file.

Run the narrowest target that exercises the code you changed while iterating, such as
`a-novel test --type=go -y` or a raw `go test ./<pkg>/... -run <Test>`. Reserve the full
`a-novel test -y` for the final check before pushing, and add the race detector when the change
touches concurrent code, a DAO or shared test values.
