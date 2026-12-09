# Go tests

Tests define behavior, document contracts and catch regressions. Every A-Novel Go repository writes them the same way: one test function per type, a table of cases, parallel sub-tests and `require` assertions, in the external test package. A service tests each layer on its own, with generated mocks below it and a real database only in the data-access layer. A library tests its public API.

## What to test

- **Test at the closest layer that shows the behavior.** Reuse the cases and fixtures already there, and never assert the same fact again at every layer.
- **Test each shared helper and each shared error map once**, through one representative caller that covers every branch or entry.
- **Give each operation four kinds of case:** its success, the errors it raises itself, its transaction case when it writes inside one, and one case proving which shared helper or map it wires. A failure it only passes on from a shared helper belongs to that helper's tests. A handler's wiring case raises a sentinel that only its own error map holds, so a handler wired to the wrong map fails, and the case's name says so.
- **Keep every test that asserts something no other test does.** Fix a stale or failing test. Delete one only when its feature is gone, or when another test of the repository, or the dependency's own suite, makes each of its assertions.
- **Read coverage as a signal, never a target.** A gap in glue code or a constructor is fine. A gap in business logic, an error path or a protocol translation is not. Ask of each test whether a bug in the code would make it fail.

While a change is a draft, write only the tests that pin a bug, an invariant or a design decision. The full regression suite comes once its scope is approved.

## Run the tests

[Test and build](../cli/test-build.md) covers the CLI. Run the narrowest target that exercises your change, and the whole suite before you push:

```bash
a-novel test --type=go -y                  # every Go test of the repository
a-novel test --type=go -y -C pkg/go        # one directory
go test ./internal/dao/... -run TestPgItemGet  # one package, while you iterate
```

`a-novel test` gives the tests that need a database a throwaway one. CI runs every Go test with the race detector, so run it yourself before you push a change to concurrent code, to a DAO, or to tests that share values across parallel cases.

## Files, packages and names

A test file takes the name of the file it covers, plus `_test.go`:

| Production file   | Test file              |
| ----------------- | ---------------------- |
| `pg.itemGet.go`   | `pg.itemGet_test.go`   |
| `rest.itemGet.go` | `rest.itemGet_test.go` |
| `itemGet.go`      | `itemGet_test.go`      |

The underscore matters. Go leaves only files ending in `_test.go` out of the production build. A file named `something.test.go` compiles into the binary, with every test-only value it declares.

A test function is named after the type or function it tests, `Test<Name>`, one per exported type or function: `TestPgItemGet`, `TestRestItemGet`, `TestGrpcItemGet`, `TestItemGet`. The name says what is under test, never what the test does, so `TestReturnsErrorOnBadInput` is wrong. Each scenario is a sub-test:

- `Success` for the happy path, and `Success/<Variant>` for several valid scenarios, such as `Success/Empty`;
- `Error/<What>` for each failure, such as `Error/NotFound` or `Error/Internal`.

A sub-test name has no space: `go test -run` splits on `/`, and a space breaks the filter.

Tests live in the external test package, `package dao_test` beside `package dao`. They then use the package as its callers do, through its exported API. A test that needs an unexported seam, such as a command's constructor, stays in the package, in a file named `<file>_internal_test.go`, which the `testpackage` linter skips. Never export a symbol only to test it.

## Table-driven tests

A test with more than one case declares a table of cases, then runs each in a parallel sub-test:

```go
func TestGrpcItemGet(t *testing.T) {
	t.Parallel()

	testCases := []struct {
		name string

		request     *templatev0.ItemGetRequest
		serviceMock *serviceMock[*core.Item]

		expect       *templatev0.ItemGetResponse
		expectStatus codes.Code
	}{
		{name: "Success" /* ... */},
		{name: "Error/NotFound" /* ... */},
		{name: "Error/Internal" /* ... */},
	}

	for _, testCase := range testCases {
		t.Run(testCase.name, func(t *testing.T) {
			t.Parallel()
			// ...
		})
	}
}
```

- **Declare the table in its own variable** before the loop, never inline in the `range`.
- **Call `t.Parallel()`** first in the test function and first in every sub-test.
- **Name a generic failure `errFoo`**, `errors.New("foo")`, for the cases that need an error no sentinel matches.
- **Describe each mock's result as a pointer**, to a small struct holding the response and the error. A nil one means the mock must not be called. The template declares one generic struct per package in `utils_test.go`, `serviceMock[Resp]` or `daoMock[Resp]`, and older services declare one inside each test function. Follow the package you are in.

A test with a single case needs no table, as the template's `TestAppPresetDefault` shows.

A test that calls `t.Setenv` or swaps process-global state cannot run beside others, so it stays a top-level function of its own. `t.Setenv` panics under a parallel parent, and a swapped global leaks into sibling sub-tests. A test that swaps a global carries the directive with its reason, as in `//nolint:paralleltest // Replaces the process-wide tracer provider.` A `t.Setenv` test without sub-tests needs no directive: `paralleltest` skips it, and `nolintlint` would report the directive as unused. Its doc comment gives the reason instead. A `t.Setenv` test that runs several sub-tests, or a table of them, carries the directive: `paralleltest` still reports each of those sub-tests that skips `t.Parallel()`.

## Assertions and context

Assert with `require`, never `assert`. A sub-test then stops at its first failure, instead of going on to misleading output or a panic:

```go
require.NoError(t, err)
require.ErrorIs(t, err, testCase.expectErr)
require.Equal(t, testCase.expect, res)
```

When a `json.RawMessage` makes equal payloads compare unequal, compare their encoded forms:

```go
jsonExpect, err := json.Marshal(testCase.expect)
require.NoError(t, err)
jsonResult, err := json.Marshal(result)
require.NoError(t, err)
require.JSONEq(t, string(jsonExpect), string(jsonResult))
```

Pass `t.Context()` where the code under test takes a context, never `context.Background()`. The context ends with the test, which cancels whatever it left running.

## Mocks

mockery generates the mocks from each consumer's interfaces. Run `pnpm generate:go` after you add or change an interface, and never write a mock by hand.

- **Build a mock with its generated constructor**, `handlersmocks.NewMockRestItemGetService(t)`. The constructor registers `AssertExpectations` with `t.Cleanup`, so each sub-test ends by checking that every expected call happened. Never call `AssertExpectations` yourself, and never build a mock as `&MockX{}`, which skips it.
- **Set each expectation through `EXPECT()`**, with `mock.Anything` for the context and the concrete value for every other argument, since those values are the contract under test:

  ```go
  if testCase.serviceMock != nil {
  	service.EXPECT().
  		Exec(mock.Anything, &core.ItemGetRequest{ID: itemID}).
  		Return(testCase.serviceMock.resp, testCase.serviceMock.err)
  }
  ```

- **Add `.Once()`** when you register the same method several times, such as once per item of a slice.
- **Match a value the code generates with `mock.MatchedBy`**, such as a new ID or a timestamp. Inside the matcher, use `assert`, which reports the mismatch and returns a bool:

  ```go
  Exec(mock.Anything, mock.MatchedBy(func(request *dao.ItemCreateRequest) bool {
  	// A UUIDv7 sorts by creation time, which the list order relies on.
  	return assert.Equal(t, uuid.Version(7), request.ID.Version()) &&
  		assert.WithinDuration(t, time.Now(), request.Now, time.Minute) &&
  		assert.Equal(t, "test item", request.Name)
  })).
  ```

Read the testify and mockery documentation before you use a matcher or an assertion you have not used before. A misused one passes silently.

## Helpers and fixtures

A package's shared helpers and values live in its `utils_test.go`.

- **A helper that cannot fail takes no `t`**, such as a pure lookup or builder.
- **A helper that can fail takes `t *testing.T` first** and calls `t.Helper()` first, so a failure points at its caller.
- **A setup error that should never happen panics**, which shows a bug in the test rather than in the code:

  ```go
  func mustEncryptBase64Value(t *testing.T, data any) string {
  	t.Helper()

  	res, err := lib.EncryptMasterKey(libtest.MasterKey, data)
  	if err != nil {
  		panic(err)
  	}

  	return base64.RawURLEncoding.EncodeToString(res)
  }
  ```

- **A fixture helper that writes to a test database takes the sub-test's `t` and uses `require`.** A constraint failure there is a bug in the test data, and `require` reports it at the caller.

### Fixtures shared across packages

Go keeps a package's `_test.go` files to that package, so a fixture that several packages share lives in a regular `.go` file. Put it in a subpackage of its own, named after its layer plus `test`, as the standard library's `httptest` is:

| Layer     | Subpackage                    | Package      |
| --------- | ----------------------------- | ------------ |
| `config/` | `internal/config/configtest/` | `configtest` |
| `lib/`    | `internal/lib/libtest/`       | `libtest`    |
| `core/`   | `internal/core/coretest/`     | `coretest`   |

```go
// Package configtest holds the configuration fixtures the service's
// tests share. Only _test.go files import it.
package configtest

// PostgresPreset is the PostgreSQL configuration the integration tests
// connect with. It aliases the production preset, so tests read the same
// discrete settings.
var PostgresPreset = config.PostgresPresetDefault
```

Only test files import these packages, so they stay out of the binary. A test preset in a production package, guarded only by a `Test` prefix, is compiled in, and a later change can wire it into production without any review flag. Name each fixture package after its layer: two packages both named `testutils` force an alias at every import.

### Static and large test data

Keep a short value inline when it makes a case easier to read. Put a structured definition or a large payload under the package's `testdata/` directory, and embed it from a `_test.go` file with `//go:embed`.

- **Write a fixture a person authors in YAML**, and convert it to the production format only at the boundary the test exercises.
- **Keep JSON where its exact form is the behavior:** parser and encoder cases, exact wire bytes, malformed JSON, size limits. A production JSON asset, such as a JSON Schema, keeps its format when a test embeds it.
- **Keep one canonical large value**, and derive each case's small variant from it. When several packages need the same data, its `*test` package owns it.

Reuse the repository's YAML parser. A repository without one adds it as [any dependency](./choosing-dependencies.md), with a maintainer's approval.

## Service tests by layer

Each layer of a [Go service](./go-services.md) tests in isolation: the DAO against a real database, everything above it against mocks of the layer below.

### DAO tests

A DAO test runs its queries against a real PostgreSQL database, never a mock. `postgrestest.RunDBTest` gives each sub-test a fresh database cloned from a migrated template, and drops it at cleanup, so cases never interfere, even when they reuse fixture keys:

```go
func TestPgItemGet(t *testing.T) {
	t.Parallel()

	testCases := []struct {
		name string

		id uuid.UUID

		expect    *dao.Item
		expectErr error
	}{
		{name: "Success", id: itemID, expect: &itemOne},
		{name: "Error/NotFound", id: absentID, expectErr: dao.ErrItemNotFound},
	}

	daoItemGet := dao.NewPgItemGet()

	for _, testCase := range testCases {
		t.Run(testCase.name, func(t *testing.T) {
			t.Parallel()

			postgrestest.RunDBTest(
				t, configtest.PostgresPreset, migrations.Migrations,
				func(ctx context.Context, t *testing.T) {
					t.Helper()

					insertItems(ctx, t)

					item, err := daoItemGet.Exec(
						ctx, &dao.ItemGetRequest{ID: testCase.id},
					)
					require.ErrorIs(t, err, testCase.expectErr)
					require.Equal(t, testCase.expect, item)
				},
			)
		})
	}
}
```

- **Build the DAO once**, outside the loop.
- **Insert copies of shared fixtures.** bun scans each inserted row back into the value it was given, so two parallel cases inserting one shared value race. The template's `insertItems` inserts `new(itemOne)`, a fresh copy, each time.
- **Give a filter or an order enough rows to mean something.** A filter case needs at least one row that matches and one that does not.
- **Use fixed UUIDs and fixed timestamps**, such as `uuid.MustParse("00000000-0000-0000-0000-000000000001")`, so the data reads plainly and every run matches.

### Core tests

A core test mocks every dependency, one mock per interface, and opens no database. It builds the operation with its mocks, calls `Exec` with `t.Context()`, and checks the result and the error.

- **A transaction comes from golib's `transactiontest`.** `transactiontest.NewTransactor()` runs the callback inline. Assert its `Calls()` where the number of scopes is the behavior. `transactiontest.NewFailingTransactor(err)` stands in for a transaction that cannot open: when the case also proves that no dependency is reached, it proves the writes sit inside the transaction. A case that observes what runs inside the transaction passes a local function type with a `WithinTx` method. Never generate a mock of golib's `Transactor`.
- **A real rollback needs a real database.** Test it with `postgrestest.RunDBTest`. The passthrough transaction of `postgrestest.RunTransactionalTest` cannot tell a working transactor from a broken one.
- **An operation that calls a dependency per item** registers one expectation per item, each with `.Once()`.
- **An operation that returns a collection** gets a `Success/Empty` case that expects an empty, non-nil slice, as in `&core.ItemPage{Items: []*core.Item{}}`. The operation maps its rows into a new slice, which is never nil, so a `nil` expectation would hide a regression.

### REST handler tests

A REST handler test calls the handler with `net/http/httptest`, with no server:

```go
request := httptest.NewRequestWithContext(
	t.Context(), http.MethodGet, testCase.target, nil,
)

w := httptest.NewRecorder()
handlers.NewRestItemGet(service, configtest.Logger).ServeHTTP(w, request)

requireResponse(
	t, w.Result(), testCase.expectStatus, testCase.expectResponse,
)
```

- **Send the route's real method and path**, such as `GET /v0/item`, never `/`.
- **Decode the body into `any`**, as the template's `requireResponse` does, and compare it with a `map[string]any`. The test then shares no type with the handler, and a number reads as `float64` as it does on the wire. An empty list expects `[]any{}`: Go encodes a nil slice as `null` and an empty one as `[]`, two different contracts.
- **Cover** the success, each sentinel the handler maps itself, one case per shared error map it wires, the 500 fallback, and invalid input when the handler parses it before calling the service.
- **Assert the body on success only.** An error case checks its status alone, unless its body or a header is a protocol contract: an OAuth 2.0 error response, a `WWW-Authenticate` challenge, a `Retry-After`.
- **Return core sentinels from the service mock**, such as `core.ErrItemNotFound`, never DAO ones. The real service translates DAO errors, and a handler test never imports `dao`.

### gRPC handler tests

A gRPC handler test calls the method directly and reads the status through the package's `requireStatus` helper:

```go
response, err := handlers.NewGrpcItemGet(service).ItemGet(
	t.Context(), testCase.request,
)
requireStatus(t, err, testCase.expectStatus)
require.Equal(t, testCase.expect, response)
```

```go
// requireStatus checks the gRPC status a handler answers with. A server
// fault must keep errFoo, which every Internal case's service mock
// returns, as its cause, so the server span names its type.
func requireStatus(t *testing.T, err error, expectStatus codes.Code) {
	t.Helper()

	result, ok := status.FromError(err)
	require.True(t, ok, "not a gRPC status: %v", err)
	require.Equal(
		t, expectStatus, result.Code(),
		"got %s (%v)", result.Code(), err,
	)

	if expectStatus == codes.Internal {
		require.ErrorIs(t, err, errFoo)
	}
}
```

- **Set `expectStatus: codes.OK` on success.** `status.FromError` reads a nil error as `OK`. Every error case expects a nil response.
- **Cover** the success, each code the handler maps itself, the `Internal` fallback, and invalid input when the handler parses it first.
- **A list handler's `Success/Empty` case sets its repeated field explicitly**, as `&templatev0.ItemListResponse{Items: []*templatev0.Item{}}`. `lo.Map` returns an empty, non-nil slice, so a response with a nil field fails the comparison.
- **A server-fault case has its service mock return `errFoo`.** `requireStatus` then proves that `grpcf.Fault` kept the cause.

### Target wiring

A service tests its own wiring of golib's service-token gates, never the gates: golib's tests cover their cases. `cmd/rest`'s `TestNewRouter` and `cmd/grpc`'s `TestNewServer` build the real router or server and check what the wiring decides, one case each:

- the liveness ping (REST) and the health service (gRPC, `SERVING`) answer without a token;
- a gated route, such as the healthcheck, refuses a call without a token: 401, or `Unauthenticated` for a unary call and a stream;
- a valid token, signed by golib's `servicetokentest.NewIssuer`, passes;
- the opt-out, `SERVICE_ISSUER_OPTIONAL`, admits a call without a token;
- an empty issuer returns `servicetoken.ErrIssuerRequired`;
- an unknown path answers 401 without a token, which proves the gate wraps the whole router and not only the version prefix.

### lib tests

`internal/lib` tests are pure unit tests, with no mock and no database. Cover the edge cases: invalid input, boundaries and every error path. A process secret reaches a `lib` function as an argument, so the test passes the fixed value of its `libtest` package, such as JSON Keys' `libtest.MasterKey`.

### Client tests

`pkg/go` tests call a running service through the exported client, with nothing mocked: they test the real integration path. `a-novel test` starts the service stack they need. [The Go client](./go-services.md#the-go-client) lists the trace and dependency cases every client test keeps.

## Library tests

A kit library tests its public API exhaustively: every exported function, every documented error path, the edge cases and boundaries. A graduated library such as `jwt` gates its coverage with Codecov and keeps it high.

- **Write `Example` functions for the public API**, `Example_xxx` and `ExampleType_method`. pkg.go.dev renders them as documentation, and `go test` runs them, so they cannot rot. A standalone library gives each major entry point one.
- **A library with a single shared fixture package may name it `testutils`**, as `jwt` does. The layer-named packages above keep several fixture packages apart in a service.
- **A package that wraps an external system** tests against a real one. golib's `postgres` packages need a throwaway server, which golib's [contributing guide](https://github.com/a-novel-kit/golib/blob/master/CONTRIBUTING.md) starts.

## Deep dive: concurrency, subprocess and ordering tests

- **Fail on the old code.** Run a new regression test once against the production file as `master` has it, and watch it fail. A test that passes either way pins nothing.
- **Race the whole operation.** A race between two critical sections of a helper spans a few instructions, and goroutines racing that helper alone rarely interleave. Release several goroutines at once through a closed channel, each running the full public operation, then assert that exactly one of them did the work.
- **Fail without `-race` too.** Write the unsynchronized access so the race detector flags it, and also assert its observable outcome, such as a copy that must not see a later write. The test then fails in a run without `-race`.
- **Drive a subprocess with a stand-in binary.** Write a stand-in script for a tool such as `podman` or `go` to a `t.TempDir()`, and put that directory first on `PATH` with `t.Setenv`. A stand-in that waits for a file the test creates holds the code under test inside a window, such as a kill during `compose up`, with no hook in production code. `t.Setenv` keeps that test out of `t.Parallel`.
- **Repeat a result that depends on map order**, 50 times for example, in one case. One passing run proves nothing.
- **Bound every wait.** A test that waits for a goroutine, a stream or a pipe to end selects on `time.After` with a bound of a few seconds, and fails naming what is still open. A regression then fails the test instead of hanging the suite.

## Deep dive: parallel test pitfalls

- **A `//nolint:paralleltest` without a real reason** silences the linter and can hide a data race. Check the reason, a global mutation or a resource that cannot be shared. When it was only a previous author's doubt, remove the directive and fix what it hid.
- **A parallel sub-test that assigns an outer variable races.** Sub-test closures run at once, so `err = ...` on an `err` declared outside the closure is a data race. Declare a new local with `:=` inside the closure, above all for the `err` that setup code and the loop share.
- **A table case's closure that captures the parent `t`** calls `FailNow` from the wrong goroutine when its `require` fails. Pass the sub-test's `t` into the closure, or build the value in a helper that panics on an impossible setup error.
- **An executable stub written inside a parallel test** can fail with "Text file busy" ([golang/go#22315](https://github.com/golang/go/issues/22315)). A child that a sibling test forks keeps the stub's open write descriptor until it execs. Write the stub while holding `syscall.ForkLock.RLock()`, which keeps every fork out. A stub written in a `t.Setenv` test is safe, since that test never runs beside parallel ones. A script that reads the stub through `$(...)` swallows the failure, so print the script's output in the assertion.
