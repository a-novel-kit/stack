# Go

This page holds the conventions every A-Novel Go repository shares: the services, the kit libraries and the CLI. One set of habits across repositories means a reader who knows one package finds their way in any other. Services add [their own layer rules](./go-services.md), libraries add [theirs](./go-libraries.md), and tests follow [Go tests](./go-testing.md).

## Match the code around you

Read a file before you change it, then the sibling files of its package and the interfaces it uses and exposes. The repositories are consistent on purpose, so coherence with the code around you outranks personal preference. When two files disagree, the newer one and the one closest to your change win. Ask a maintainer when it stays unclear.

## Tooling

Every Go repository wraps its tools in pnpm scripts, which [Test and build](../cli/test-build.md) lists with the rest:

| Script             | Runs                                             | When                                        |
| ------------------ | ------------------------------------------------ | ------------------------------------------- |
| `pnpm generate:go` | `go generate`: the mocks and the protobuf code   | After you change an interface or a `.proto` |
| `pnpm format:go`   | `go mod tidy`, then `golangci-lint` with `--fix` | After each change                           |
| `pnpm lint:go`     | `golangci-lint`                                  | After each change                           |

In a service, `pnpm generate:go` also records the migration snapshots against the service's database. Start the database first, as [Test the migrations](./migrations.md#test-the-migrations) shows.

Fix a lint finding in a file you touch, even one you did not introduce. Give every symbol you add or change a doc comment, as [code comments](./code-comments.md) describes.

Each tool is pinned in a modfile of its own beside `go.mod`, such as `golangci-lint.mod`, as [package scripts](./package-scripts.md) describes, and runs through it as `go tool -modfile=golangci-lint.mod golangci-lint`.

Every Go repository's `.golangci.yaml` turns on staticcheck's `ST1003`, which checks the casing of common initialisms, and the `modernize` linter, which reports the idioms a newer Go release offers.

### When lint fails locally and passes in CI

`golangci-lint.mod` pins the version. A finding only your machine reports usually comes from a stale analyzer cache. Facts about the standard library go stale across toolchain bumps. Once staticcheck can no longer prove that `(*testing.T).Fatalf` stops the test, every `if x == nil { t.Fatalf(…) }` followed by a use of `x` reads as a nil dereference. Clean the cache and run the linter again:

```bash
go tool -modfile=golangci-lint.mod golangci-lint cache clean
```

A finding that survives a cold run is real. Leave the code alone for the others. The reverse case, a finding only CI reports, is in [Deep dive: lint fails only in CI](../process/ci.md#deep-dive-lint-fails-only-in-ci).

## Dependencies

Every dependency is a maintenance cost, a supply-chain risk and a constraint on later choices, so the goal is the fewest libraries doing the most. [Choosing dependencies](./choosing-dependencies.md) explains how to weigh one. In Go:

- **Use the standard library first.** `net/http`, `encoding/json`, `context`, `errors`, `time`, `crypto/*`, `slices`, `maps` and `cmp` cover most needs.
- **Reuse a module already in `go.mod`.** Read its documentation for the task at hand: a helper or option it already offers is code you neither write nor maintain. A second library that overlaps one already there is almost never worth it.
- **Get approval for a new module.** A maintainer approves each module that is not yet in `go.mod`, in the issue or the pull request, small utilities included. Kit libraries hold a [stricter bar](./go-libraries.md#dependencies-in-a-library).
- **Remove what upstream subsumes.** When a dependency or a newer Go release covers a helper of yours, delete the helper.
- **Fix what govulncheck reports.** A module that pins `govulncheck.mod` gets a `lint-go` warning in CI for each vulnerability its code reaches, and the daily CI digest collects the warnings of the default branches. The report never fails CI. Move the module to its fixed version, or the `go` directive for a standard-library finding, and confirm with the scan:

  ```bash
  go tool -modfile=govulncheck.mod govulncheck ./...
  ```

## Naming

### Packages

One directory holds one package. A package name is a short, lowercase single word, with no underscore and no capital: `dao`, `jwk`, `httpf`. Every caller types it, so keep it unambiguous and free of stutter with the types inside: `jwk.Key`, not `jwk.JwkKey`.

### Files

A multi-word file name is camelCase: `masterKeyCrypt.go`, `userSearch.go`. Snake case (`master_key.go`) and run-together words (`masterkey.go`) are both wrong. A test file takes the name of the file it covers plus `_test.go`, as [Go tests](./go-testing.md#files-packages-and-names) explains. Services add [layer prefixes](./go-services.md#names) such as `pg.` and `rest.`.

### Identifiers

- **Be explicit.** Write `userDao`, not `repo`, and `orderCreateService`, not `svc`. Ambiguity costs more than length.
- **Keep short names for conventional roles**: `w` and `r` in an HTTP handler, `ctx` for a context, `err` for an error, `i`, `k` and `v` in a loop, `t` for a test.
- **Initialisms keep Go's casing**: `ID`, `URL`, `JSON`, `JWT`, `HTTP`, `SQL`, `TTL`, `DSN`, `KID`, as in `GcloudProjectID`, `GrpcURL` and `PostgresDSN`. An initialism that starts an unexported name is all lowercase: `id`, `url`.
- **Layer and protocol prefixes are words**: `Rest`, `Grpc`, `Pg`, `Jwk`, `Dao`, as in `RestJwkGet`, `GrpcClaimsSign`, `PgJwkSearch` and `JwkSearchDao`. Generated code keeps the casing its generator chose, such as protobuf's `GetId`.
- **Leave imported package names unshadowed.** A variable named `json`, `http`, `context`, `errors` or `time` hides the package; rename the variable.
- **Declare a zero value with `var`**: `var position int`. Keep `:=` for a value computed on the spot.
- **Name a default after the field it fills**, then `Default`: `ItemListLimitDefault` fills `ItemListRequest.Limit`. A synonym such as `ItemListDefaultSize` gives one value two names.

## Constructors and pointers

A type with a constructor takes `New<Type>(deps...) *<Type>`. Return the concrete pointer. An interface return is for a type hidden by design, such as a service's exported client.

Build a struct with a composite literal, which reads the same whether the struct is empty or not:

```go
func NewPgItemGet() *PgItemGet { return &PgItemGet{} }

func NewItemGet(dao ItemGetDao) *ItemGet { return &ItemGet{dao: dao} }
```

`new(T)` for a struct is a second style for the same thing, so replace it when you work in the file.

`new(expr)` makes a pointer to a value, as in `new(time.Now())`. It replaces `lo.ToPtr` and every pointer helper of its kind. The `modernize` linter reports those, along with other idioms such as `errors.AsType` in place of a declared target and `errors.As`.

## Code shape

### Declarations outside control flow

Keep a declaration out of the statement it feeds, so the statement reads as control flow and a name says what the data is.

- A long literal, such as a table, a slice of structs or a map, written inside a `range`, an `if`, a `switch` or a call argument becomes a named variable declared just before the statement.
- A closure longer than three lines becomes a named function or method, unless a closure is the idiomatic form there: a `t.Run` body, an `errgroup.Go` task, an HTTP handler. In a service's dao, core and handlers layers, a closure that takes the context, such as a `WithinTx` body or a retried write, stays a closure. Every named function there opens a span, as [Go telemetry](./go-telemetry.md#spans) requires, and a wrapper's span only repeats the one below it.

### Parameters

A function takes only the parameters it uses. When a callback signature asks for more, such as `lo.Map`'s index, wrap the call in a closure:

```go
items := lo.Map(rows, func(row *dao.ItemListRow, _ int) *Item {
	return newItem(&row.Item)
})
```

`newItem` keeps its one parameter, with no unused index added to fit `lo.Map`.

### Loop variables

Since Go 1.22, each iteration of a `for` loop has its own variables, so a closure captures the right value without a copy. Delete any `item := item` copy you find in a loop: it is dead code.

## Errors

- **Write messages in lowercase, with no closing punctuation.** Errors are wrapped and read mid-sentence: `errors.New("item not found")`.
- **Declare a sentinel for each expected outcome**: `var ErrItemNotFound = errors.New("item not found")`, in the file of the type that returns it, or in a shared file when several files return it.
- **Join a library error onto your sentinel**: `err = errors.Join(err, ErrItemNotFound)`. Callers then match both identities.
- **Use one term per concept.** When the type is `Jwk`, every message about it says `jwk`, never `key` in one file and `jwk` in another. Take the term from the type name. Drifting wording is easy to write and hard to build a dashboard on.
- **Wrap with context and `%w`**: `fmt.Errorf("search users: %w", err)`. `%w` keeps `errors.Is` and `errors.As` working, and the chain of messages traces the call path.
- **Wrap at the call site.** A helper that runs one call and relabels its error is a [pass-through wrapper](./simplicity.md#shape-code-for-a-scanning-reader): one more frame to step through, for a label.

  ```go
  payload, err := json.Marshal(claims)
  if err != nil {
  	return nil, fmt.Errorf("marshal claims: %w", err)
  }
  ```

- **Handle every error.** When one can be dropped, write `_ = ...` with a comment saying why.

An error that reaches a span is reported once, where it starts, as [Go telemetry](./go-telemetry.md#reporting-errors) describes.

## Context and time

- **Pass a context as the first parameter** of each function that needs it. A struct never stores one, since a context belongs to one call.
- **A context flows down**, from caller to callee. A function never returns one.
- **Context values carry request-scoped data that crosses API boundaries**: a transaction, a span, an authentication token. Optional arguments go in parameters.

When an operation derives several timestamps from now, such as `created_at` and `expires_at`, read the clock once:

```go
now := time.Now()

request := &dao.InsertRequest{Now: now, Expiration: now.Add(cfg.TTL)}
```

Two reads give two instants, so the gap between the timestamps is not exactly the TTL, and a test cannot freeze them. Read the clock twice only to measure a duration.

## Secrets

- **Never log, trace or return credential material**: passwords, tokens, API keys, private keys, key ciphertexts, signed tokens. Record identifiers such as `user.id` or `key.id`. A redaction of the same length, such as `*****`, still carries the length of the secret. The semgrep rule `a-novel-no-secret-in-span-attribute` refuses a span attribute named after a credential.
- **Keep secrets out of error messages and responses.** Errors are logged, and responses are cached and indexed.
- **Compare secrets in constant time**, with `crypto/subtle.ConstantTimeCompare`. `==` and `bytes.Equal` return at the first differing byte.
- **Give a miss the cost of a wrong secret.** On an authentication path, a missing subject runs the same work as a wrong secret, such as a throwaway hash comparison, so timing does not reveal whether the subject exists.
- **Build on established cryptography**: the standard library's `crypto` packages or [`jwt`](https://github.com/a-novel-kit/jwt). Implement no primitive yourself.

## Deep dive: performance traps

[Simplicity](./simplicity.md#keep-simple-code-fast) lists the traps every language shares. Go adds these:

- **Recursion on input depth.** A goroutine's stack grows by copying itself. Past its maximum size, Go stops with a fatal error that `recover` cannot catch, and the whole process exits. `fs.WalkDir` walks files, whose depth the file system bounds. Walk any other tree shaped by input with an explicit stack:

  ```go
  stack := []*Node{root}

  for len(stack) > 0 {
  	node := stack[len(stack)-1]
  	stack = stack[:len(stack)-1]

  	visit(node)

  	stack = append(stack, node.Children...)
  }
  ```

- **`defer` inside a loop.** A deferred call runs when the function returns, not when the iteration ends, so every file, lock or span the loop opens stays open until then. Move the loop body into a function that defers its own cleanup.
- **Setup repeated per call.** `regexp.MustCompile`, `template.Must(template.New(…).Parse(…))` and `&http.Client{}` belong in a package variable or the constructor. A client built per call also loses its connection reuse.
- **Expensive work in a package variable.** A package-level initializer runs in every binary that links the package, test binaries and consumers of a published client included. Keep it to cheap setup such as a compiled `regexp`. Build an expensive value, such as a password hash, on first use with `sync.OnceValue`, and warm it at the entrypoint when the first request must not pay for it. `GODEBUG=inittrace=1` prints each package's init time and allocations.
- **A goroutine per item.** An unbounded fan-out has no ceiling on memory or open connections. Use `errgroup.Group` with `SetLimit`.
- **`append` into a slice without capacity.** Each time the backing array fills, `append` allocates a larger one and copies every element. When the final length is known, allocate once: `make([]T, len(source))` assigned by index, or `make([]T, 0, len(source))` when a filter may drop items.
- **A slice built to be joined.** Collecting parts into a `[]string` for `strings.Join` allocates the slice, grows it, and copies every part a second time. Write the parts into a `strings.Builder`, with `Grow` first when the length is easy to bound:

  ```go
  var sb strings.Builder

  sb.WriteString(base)

  for _, segment := range segments {
  	sb.WriteByte('/')
  	sb.WriteString(url.PathEscape(segment))
  }

  return sb.String()
  ```

- **A value encoded through an intermediate.** `json.Marshal` then `w.Write` holds the whole payload before sending it, and every `[]byte(s)` or `string(b)` conversion copies the data. Encode into the destination, as golib's `httpf.SendJSONStatus` does with `json.NewEncoder(w)`, and keep one representation from read to write.
- **A body read whole.** `io.ReadAll` on an untrusted request or response body has no ceiling. Wrap the body in `http.MaxBytesReader` or `io.LimitReader` first.
- **A pipe abandoned by an early return.** The writer of an `io.Pipe` or a `cmd.StdoutPipe` blocks once nobody reads, and `cmd.Wait` blocks with it. Defer the reader's `Close` right after creating it, or kill the process before `Wait` on a failure path.
- **A shared fetch under a lock or a request context.** A cache refresh that fetches while holding its write lock stalls every reader for the fetch's latency. One caller's context also cancels the fetch for every waiter. Fetch outside the lock under `context.WithoutCancel(ctx)` with its own timeout, then swap the result in.
- **`fmt.Sprintf` to join strings on a hot path.** It boxes every argument into an `any`, and each box allocates. Join with `+` or a `strings.Builder`. Take one segment with `strings.Cut` rather than `strings.SplitN`.

`time.After` in a loop leaks nothing since Go 1.23: the runtime collects an unreferenced timer. Keep it, since a `Ticker` changes the pacing.

Package variables, constant tables and startup code keep `strings.Join`, `fmt.Sprintf` and `+`. They run once, so a builder there costs readability and saves nothing.

## Deep dive: correctness traps

Each of these reached a default branch once. Read them before you write or review code that shares state across goroutines, runs a subprocess, serves a stream or a unix socket, builds a URL from parts, or decrypts input.

### Shared state

- **A struct copy shares its maps and slices.** `snapshot := *live` copies each map's header, not its entries. A caller that reads the copy without the lock then races the writer, and a concurrent map read and write is a fatal error that `recover` cannot catch. Clone every map and slice the copy exposes, with `maps.Clone` and `slices.Clone`, while the lock is still held.
- **A map or slice argument aliases the caller's.** A map value refers to its table and a slice shares its backing array. A function that writes into one, or a struct that keeps one it received, changes what the caller holds, with no pointer in sight. Clone at the boundary that keeps or mutates it.
- **`append` on a subslice overwrites its parent.** `head := s[:n]` keeps the capacity of `s`, so `append(head, x)` writes into `s[n]`. Cap the subslice with a full slice expression, `s[:n:n]`, or clone it before appending.
- **`range` hands out copies.** `for _, v := range items` copies each element. A write to `v` never reaches the slice, and a large struct is copied on every turn. Index the slice, as in `items[i].Status = …`, to change an element or to avoid the copy.
- **A check and its act in two critical sections.** Two callers both pass the check before either acts, so both start the same work. Check and record the claim under one lock, so a concurrent caller finds the claim. When the work itself is long, hold a per-key lock for its whole duration instead. Make that lock a one-slot channel, so a waiter whose context ends can give up.
- **Two sides that each finish one action.** A kill that arrives before a start has its process finds nothing to stop. Give each side one critical section that records its own state and reads the other's. The kill marks the target stopping, and the start, once it holds its handle, sees the mark and stops what it started. Whichever side comes second finishes the action. Move a state forward only from the state you expect, so a late "running" never overwrites "stopping" or "terminated".
- **A caller's cancellation recorded as the outcome.** A wait that ends with `context.Canceled` or `context.DeadlineExceeded` says nothing about the work it waited on, which may still succeed. Record a result only from the work itself.

### Subprocesses

- **`exec.CommandContext` kills only the direct child.** The child's own children inherit its stdout and stderr. After a cancel they keep the pipes open, and the reader waits for them. Run the command in its own process group and kill the group. `WaitDelay` bounds the wait for a descendant that left the group with `setsid`:

  ```go
  cmd := exec.CommandContext(ctx, name, args...)
  cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}
  cmd.Cancel = func() error {
  	return syscall.Kill(-cmd.Process.Pid, syscall.SIGKILL)
  }
  cmd.WaitDelay = 5 * time.Second
  ```

- **`bufio.Scanner` stops at its buffer cap.** A line longer than the cap ends the scan with `bufio.ErrTooLong`, silently when the loop never checks `Err`. A child process still writing to that pipe then blocks, and so does `cmd.Wait`. Hand an overlong line out in buffer-sized pieces with a `SplitFunc`, or check `Err` and drain the reader.

### Servers and sockets

- **`http.Server.Shutdown` never cancels request contexts.** It closes the listeners and waits for active requests, so an open stream holds it for its whole timeout. Give each streaming handler a context that also ends when the server stops, from a stop channel its owner receives. Leave `BaseContext` unset for this: its context ends every request, an in-flight unary call included.
- **Closing a unix listener unlinks its socket.** A listener from `net.Listen("unix", path)` removes `path` on `Close`, and `http.Server` closes it on both of `Serve`'s exits. An `os.Remove(path)` after shutdown can delete the socket a successor already bound there.

### Values built from parts

- **Resolution in map order.** `range` over a map yields a different order on every run. A pass that resolves values depending on one another, such as a URL derived from a port, then gives a random result. Resolve in an explicit order, the values the others read first.
- **A URL or DSN joined from strings.** A password holding `@`, `/`, `:` or `#` breaks a connection string concatenated by hand. Build the value with `url.URL` and `url.UserPassword`, which escape each part.

### Decryption input

`cipher.NewCBCDecrypter`, `CryptBlocks` and an AEAD's `Open` panic on a wrong IV, nonce or block length. An integrity check does not protect them when the sender can know the key, as with public-key key management. Check every length the sender controls first, and return the invalid-token error. A server that recovers panics loses the request, and anywhere else the process exits.
