# Go services

A-Novel's backend services share one Go layout, so the same kind of file sits in the same place in each and only the domain differs. [Services](../architecture/services.md) explains the layers and why they exist. This page covers how each one is written. [`service-template`](https://github.com/a-novel/service-template) implements every convention on a placeholder `item` resource: read it beside this page. When you set or change a convention in a service, change the template too, in a pull request opened alongside it. A service the change has not reached yet takes it in a pull request of its own, never piecemeal inside an unrelated change.

## Layout

```text
cmd/<target>/      one main.go per target: a server or a job
internal/
  config/          configuration types, and the env package that reads them
  lib/             the few helpers no dependency offers, ideally none
  dao/             data access: PostgreSQL and other stores
  core/            business logic
  handlers/        REST and gRPC transport
  models/
    migrations/    SQL migrations, each an up and a down
    proto/         protobuf definitions
pkg/go/            the Go client, when another service calls this one
pkg/js/            the REST client
```

Imports run one way, down the layers:

| Package    | Imports                                                                                       |
| ---------- | --------------------------------------------------------------------------------------------- |
| `config`   | no other internal layer                                                                       |
| `lib`      | no other internal layer                                                                       |
| `dao`      | `config`, `lib`                                                                               |
| `core`     | `config`, `lib`, and `dao` for its request and entity types, reaching DAOs through interfaces |
| `handlers` | `config`, `lib`, and `core`, reaching core operations through interfaces                      |
| `cmd`      | every layer, to wire them together                                                            |

- **Transport stays in handlers.** HTTP status codes, JSON and gRPC codes live there alone. A core file that calls `http.Error`, `json.Marshal` or `status.Errorf` moves that call to its handler.
- **Handlers never import `dao`.** A handler that maps a DAO sentinel uses core's re-export, such as `core.ErrItemNotFound`.
- **Proto types stay in handlers.** A handler converts between the generated types and core's models, so `core` and `dao` never see a proto type.
- **`internal/lib` stays as small as it can.** It holds only what neither the standard library nor a dependency offers, and its functions open no span. Agree with a maintainer before adding to it, and delete what a newer upstream subsumes. GenAI's provider connectors are its one [accepted exception](https://github.com/a-novel/service-genai/blob/master/CONTRIBUTING.md) to consumer-owned interfaces.

## Names

Files take a fixed prefix per layer, on top of [Go's camelCase file names](./go.md#files):

| Layer or role      | File                                | Example                                         |
| ------------------ | ----------------------------------- | ----------------------------------------------- |
| DAO operation      | `pg.<entity><Operation>.go`         | `pg.itemGet.go`                                 |
| DAO query          | `pg.<entity><Operation>.sql`        | `pg.itemGet.sql`                                |
| DAO entity         | `pg.<entity>.go`                    | `pg.item.go`                                    |
| Core               | `<entity><Operation>.go`            | `itemGet.go`                                    |
| Handler            | `<protocol>.<entity><Operation>.go` | `rest.itemGet.go`, `grpc.itemGet.go`            |
| Config             | `<subject>.config.go`               | `app.config.go`                                 |
| Config defaults    | `<subject>.config.default.go`       | `app.config.default.go`                         |
| Lib                | `<subject>.go`                      | `masterKeyCrypt.go`                             |
| Shared layer types | `common.go`                         | the sentinels a layer shares                    |
| Core validator     | `validate.go`                       | the `validate` instance and `ErrInvalidRequest` |
| Test               | `<file>_test.go`                    | `pg.itemGet_test.go`                            |

Types follow the same scheme:

| Kind                                     | Type                                                                                         | Example                         |
| ---------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------- |
| Operation                                | `<Entity><Operation>`                                                                        | `ItemGet`                       |
| Batch operation, at every layer          | `<Entities><Operation>`, plural                                                              | `ItemsDelete`, `PgItemsDelete`  |
| Request                                  | `<Entity><Operation>Request`                                                                 | `ItemGetRequest`                |
| DAO dependency, declared in core         | `<Entity><Operation>Dao`, or `<Entity><Operation>Dao<Role>` when the operation calls several | `ItemGetDao`, `JwkGenDaoSearch` |
| Service dependency, declared in core     | `<Entity><Operation>Service<Role>`                                                           | `JwkSearchServiceExtract`       |
| Service dependency, declared in handlers | `<Protocol><Entity><Operation>Service`                                                       | `RestItemGetService`            |
| Handler                                  | `<Protocol><Entity><Operation>`                                                              | `RestItemGet`, `GrpcItemGet`    |
| DAO entity, a bun model                  | the entity, singular                                                                         | `Item`                          |
| Config struct                            | named after its domain                                                                       | `App`, `Main`                   |

Handlers say `rest`, never `http`, in file and type names.

## One operation per file

Every file of `dao`, `core` and `handlers` exports one struct, named after the file. The file also declares the interface of each dependency the struct calls:

| Layer      | Struct | Interfaces                                                  |
| ---------- | ------ | ----------------------------------------------------------- |
| `dao`      | one    | none: the core file that calls a DAO declares its interface |
| `core`     | one    | one per dependency, its DAO and any sub-service             |
| `handlers` | one    | one, for the core operation it calls                        |

```go
// core/itemGet.go

// ItemGetDao is the persistence dependency ItemGet uses to read an item.
type ItemGetDao interface {
	Exec(ctx context.Context, request *dao.ItemGetRequest) (*dao.Item, error)
}

// ItemGetRequest identifies the item to fetch.
type ItemGetRequest struct {
	ID uuid.UUID `validate:"required"`
}

// ItemGet retrieves an item by its ID.
type ItemGet struct {
	dao ItemGetDao
}

func NewItemGet(dao ItemGetDao) *ItemGet {
	return &ItemGet{dao: dao}
}

func (service *ItemGet) Exec(
	ctx context.Context, request *ItemGetRequest,
) (*Item, error) {
	// ...
}
```

- **The consumer owns the interface.** `core` declares `ItemGetDao` with only the method it calls, and `dao` declares no interface at all. Neither layer then forces the other to import it, and a test of the consumer mocks the interface. An interface earns its place even with one implementation, since it is what lets a higher layer mock everything below it. Two exceptions hold: GenAI's provider connectors, and the [preflight interfaces](#core) core declares once in `common.go`.
- **An interface has one method, `Exec`.** Go usually names a method after what it does. This standard trades that for consistency, and the semgrep rule `a-novel-dep-interface-method-must-be-exec` enforces it.
- **`Exec` takes `(ctx context.Context, request *<Entity><Operation>Request)` and returns `(Result, error)`.** The request is a pointer to a struct, as `a-novel-exec-takes-request-pointer` checks, and the result a struct pointer, a slice or a named type, so either can gain a field without breaking a caller. A check returns its answer bare, since that answer never grows a field: an existence or ownership DAO returns `bool`.
- **Handlers keep their protocol's shape.** A gRPC method has its generated signature, and a REST handler implements `ServeHTTP(w, r)`. `rest.health.go` exports no struct: its `NewRestHealth` returns golib's health handler over the service's probes, beside the interface of the client a probe calls.
- **Types are stateless after construction.** The constructor sets every field and nothing changes one later, so every type is safe for concurrent use without a lock. The semgrep rule `a-novel-no-receiver-mutation` refuses a later assignment.
- **A layer shares its sentinels and types in one `common.go`**, never copied across files. Core keeps its validator and `ErrInvalidRequest` apart, in `validate.go`.
- **Mocks are generated.** mockery builds them from the interfaces into `internal/core/mocks` and `internal/handlers/mocks`. Run `pnpm generate:go` after you add or change an interface, and never write a mock by hand.

## Configuration

`internal/config` holds the configuration types and their loading, with no logic beyond parsing and defaulting. Two sources feed it:

- **YAML** holds static configuration, such as a feature flag, an algorithm choice or a policy, embedded in the binary.
- **Environment variables** hold what a deployment sets, such as ports, timeouts and hosts, each with a default. The `internal/config/env` package reads them.

Group related fields into named structs, nested by sub-domain. A `*.config.default.go` file assembles the full tree, such as `AppPresetDefault`, which `cmd` reads at startup. Test presets live apart, in [`internal/config/configtest`](./go-testing.md#helpers-and-fixtures). The service's README lists every variable.

`env.go` reads each variable through `getEnv`, which prepends a prefix when one is set: `SERVICE_TEMPLATE_ENV_PREFIX` in the template, joined with no separator. Without it, variable names are unprefixed. The prefix lets a service share an environment with another project without collisions.

The standard variables come from golib loaders, one line each, and a service never redeclares them or their defaults:

| Loader                                                       | Reads                                                                                                              |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `httpf.LoadServerConfig(getEnv, defaults)`                   | `REST_*`: the REST server, its limits and timeouts                                                                 |
| `grpcf.LoadServerConfig(getEnv, defaults)`                   | `GRPC_*`: the gRPC server                                                                                          |
| `otelpresets.LoadTelemetry(getEnv, flushTimeout)`            | `OTEL` and the OTLP endpoint, as [Go telemetry](./go-telemetry.md#export) describes                                |
| `postgrespresets.LoadConnection(getEnv, defaults)`           | `POSTGRES_*`, pool bounds included                                                                                 |
| `servicetoken.LoadConfig(getEnv)`                            | `SERVICE_TOKEN_ISSUER`, `SERVICE_TOKEN_AUDIENCE`, `SERVICE_TOKEN_CALLERS`, `SERVICE_ISSUER_OPTIONAL`               |
| `grpcf.LoadClientConfig(getEnv, "SERVICE_<NAME>", defaults)` | a dependency's `_HOST`, `_PORT`, `_TLS` and `_TOKEN_PATH`, which `main` dials with `Address()` and `DialOptions()` |

A service that needs another default overrides it on a copy of golib's, next to the reason:

```go
// restDefaults keeps golib's REST defaults but for the versioned ping path.
func restDefaults() httpf.ServerConfig {
	defaults := httpf.ServerConfigDefault
	defaults.Liveness = "/v0/ping"

	return defaults
}
```

`Connection.Preset` builds one PostgreSQL preset per role. The migrations job's preset sets its own session parameters, such as a `lock_timeout`, and the job closes it when it ends.

## Static data

Keep a production definition, such as a JSON Schema, a prompt template or a policy document, in a file of its native format, and embed it with `//go:embed`. Go owns the loading and the typing, and the native file owns the definition. Small scalar constants stay code.

Place a definition by its audience:

- **`internal/config`** holds a definition internal to the service's behavior.
- **`internal/models`** holds a definition that shapes user-facing data or contracts.

Expose each definition through a small package beside its files. The binary stays self-contained: production code never reads a definition from its working directory.

## Wiring a target

Each `cmd/<target>/main.go` wires the whole dependency graph, then starts a server or runs a job:

1. Load the configuration.
2. Initialize OpenTelemetry.
3. Set up shared contexts, such as the database connection.
4. Construct the DAOs.
5. Construct the core operations, injecting the DAOs.
6. Construct the handlers, injecting the core operations.
7. Register the routes or the gRPC services.
8. Serve until SIGINT or SIGTERM, then drain.

Injection is plain constructor calls, in `main` or in the `newRouter` or `newServer` it calls, with no framework and no reflection. `main` reads as wiring: one line per dependency, server and route, with no option literal, middleware chain or explanatory comment inline. A route's middleware is a named value from its own file, mounted with chi's `With`.

```go
func main() {
	cfg := config.AppPresetDefault

	ctx, stop := signal.NotifyContext(
		context.Background(), os.Interrupt, syscall.SIGTERM,
	)
	defer stop()

	otel.SetAppName(cfg.App.Name)

	lo.Must0(otel.Init(cfg.Otel))
	defer cfg.Otel.Flush()

	if !downtime.Started(cfg.App.DowntimeStart, time.Now()) {
		ctx = lo.Must(postgres.NewContext(ctx, cfg.Postgres))
		defer cfg.Postgres.Close()
	}

	router := lo.Must(newRouter(cfg))

	lo.Must0(httpf.ListenAndServe(ctx, cfg.Rest, router))
}
```

The template's [`cmd/rest/main.go`](https://github.com/a-novel/service-template/blob/master/cmd/rest/main.go) and [`cmd/grpc/main.go`](https://github.com/a-novel/service-template/blob/master/cmd/grpc/main.go) hold the full `newRouter` and `newServer`.

### Servers

golib builds each server in one line. `httpf.NewMux(cfg.Rest, cfg.RestLogger, cfg.App.DowntimeStart)` returns the router with the standard middleware, and `httpf.ListenAndServe` runs it. `grpcf.NewGRPCServer(ctx, cfg.GrpcLogger, cfg.App.DowntimeStart, nil, serviceToken...)` returns the gRPC server, and `grpcf.ListenAndServe` runs it. A nil base context gives each gRPC call the values of the process context, the database handle included. What differs per service, such as the ping path, is a default on the configuration copy, never an argument.

`cfg.App.DowntimeStart`, read from `DOWNTIME_START`, marks a planned downtime. From then on, both servers refuse every call with `503` or `UNAVAILABLE`, but for the liveness ping and the gRPC health service. A server started during the downtime leaves the database alone: `main` connects only while `downtime.Started` reports false, so the server starts while the database is down.

Both servers take the process context from `signal.NotifyContext`. When it ends, they drain:

- REST requests and unary gRPC calls finish within the shutdown budget. A REST request that keeps taking on work, such as a batch, mounts `httpf.EndOnShutdown(ctx)`: its context ends when shutdown begins, and it checks its context before each new piece of work.
- gRPC streams end with `UNAVAILABLE`, so their clients resume on another instance.
- The drain ends 6 seconds after SIGTERM by default, through `REST_TIMEOUT_SHUTDOWN` and `GRPC_TIMEOUT_SHUTDOWN`. The 2-second telemetry flush that follows then fits in the pod's 30-second grace period. Work still running is cut, and the server returns an error wrapping `context.DeadlineExceeded`. Authentication raises its REST budget to 25 seconds, which outlasts its SMTP send timeout.

`main` never calls `os.Exit`: it returns, so the deferred flush and close run.

### Service-token gates

The service-token gates fail closed. `httpf.ServiceTokenGate` and `grpcf.ServiceTokenGate` return `servicetoken.ErrIssuerRequired` without `SERVICE_TOKEN_ISSUER`, unless `SERVICE_ISSUER_OPTIONAL` is true, which only local and test stacks set. `newRouter` and `newServer` return that error, so `lo.Must` in `main` stops the process at startup. The REST gate leaves open the paths it lists, such as the liveness ping, and the gRPC gate leaves open the health service. A service tests its own wiring of the gates, as [Go tests](./go-testing.md#target-wiring) describes.

### Ping and health

- **`httpf.Ping`** answers the liveness path with `pong`.
- **`httpf.Health`** runs its named probes at once, each under its own span, and answers `{"client:postgres": {"status": "up"}}`, with 503 when a probe fails. `cmd` mounts it directly with golib's `postgres.Health`. A service writes only the probes it owns, such as a dependency's status call, in a `NewRestHealth` handler where a probe needs a client of its own.
- **A probe returns an error safe to export.** `httpf.Health` exports a probe's error on the probe's span. Authentication's SMTP probe returns `errSMTPUnhealthy`, never the error of the SMTP `Ping`, whose reply can carry a credential.
- **`grpcf.RegisterHealth(ctx, server)`** registers the health and echo services. The health service reports `SERVING` until `ctx` ends, then `NOT_SERVING`, so callers stop sending calls to a server that drains.

### Process secrets

A process secret, such as JSON Keys' master key, is parsed once in `cmd` and passed to the constructors and functions that use it. It never rides in a request context.

## Data access

A DAO persists and retrieves data from PostgreSQL or another store. It holds no business logic and translates nothing but database errors into domain sentinels. The schema keeps the data intact: a constraint holds rows consistent with each other, and the DAO maps its violation to a sentinel. Validation stays in core. A value derived from other rows comes from the schema's triggers, so no DAO statement writes it. [SQL](./sql.md#integrity-constraints) covers the constraints, and every multi-row query is a [bounded read](./sql.md#bounded-reads).

```go
//go:embed pg.itemGet.sql
var itemGetQuery string

// ItemGetRequest is the input to [PgItemGet.Exec].
type ItemGetRequest struct {
	ID uuid.UUID
}

// PgItemGet retrieves an item by its ID.
type PgItemGet struct{}

func NewPgItemGet() *PgItemGet {
	return &PgItemGet{}
}

func (dao *PgItemGet) Exec(
	ctx context.Context, request *ItemGetRequest,
) (*Item, error) {
	ctx, span := otel.Tracer().Start(ctx, "dao.PgItemGet")
	defer span.End()

	db, err := postgres.GetContext(ctx)
	if err != nil {
		return nil, otel.ReportError(span, fmt.Errorf("get postgres context: %w", err))
	}

	var entity Item

	err = db.NewRaw(itemGetQuery, request.ID).Scan(ctx, &entity)
	if errors.Is(err, sql.ErrNoRows) {
		err = errors.Join(err, ErrItemNotFound)
	}

	if err != nil {
		return nil, otel.ReportError(span, fmt.Errorf("execute query: %w", err))
	}

	return &entity, nil
}
```

- **Every query lives in an embedded `.sql` file**, run through bun's parameterized `NewRaw(query, args...)`. The SQL stays visible and reviewable, and no query is ever built from strings.
- **The file reads in one order**: the embedded query, its own sentinels, the request, the struct, its constructor, then `Exec`. `Exec` opens its span, then repeats one shape: a call, then the block that handles its error, at one indentation level.
- **The handle is `db`**, since it is a transaction only when a caller opened one.
- **An entity has one not-found sentinel.** `ErrItemNotFound` lives in the layer's `common.go`, and every DAO that misses an item joins it. Core re-exports it once, so every handler maps one name.
- **Join the sentinel in its own block**, right after the query, never inside the `if err != nil` that follows. Then report the error like any other failure, not-found included: a missing row is a real outcome, and whether it is benign is the caller's call.
- **An entity type, a bun model, has its own file**, `pg.<entity>.go`, apart from the operations that use it.
- **A check reads only the columns it needs**, through a DAO of its own that returns them. A whole-row select would read every column to compare one.

### Constraint violations

A write that breaks a constraint fails with the constraint's SQLSTATE and name. The DAO reads both with golib's `postgres.SQLState(err)`, matches them, and joins a sentinel. A foreign key violation, `23503`, means the referenced row is missing, so it maps to a not-found sentinel. A check violation, `23514`, maps to the sentinel of the limit it guards. The layer's `common.go` holds the codes:

```go
const (
	// pgForeignKeyViolation is raised when a write breaks a foreign key.
	pgForeignKeyViolation = "23503"
	// pgCheckViolation is raised when a write breaks a check constraint.
	pgCheckViolation = "23514"
)
```

```go
code, constraint := postgres.SQLState(err)

if code == pgForeignKeyViolation && constraint == "items_owner_fkey" {
	err = errors.Join(err, ErrItemOwnerNotFound)
}
```

`SQLState` returns two empty strings for an error that wraps no PostgreSQL error, nil included.

### Ownership

A DAO takes no owner. Every by-ID query of a child row matches its parent too, and its request carries the parent's ID. A caller then reaches a child only through the parent it names, so one ownership check on that parent covers the whole operation. A list by owner, such as a user's records, still filters by owner, since that filter is what the query asks for.

The ownership check is a DAO of its own, which answers `bool` in one query. Core runs it after validation and before any other DAO call. On false, core answers not-found, so a caller learns nothing about rows it cannot reach.

## Transactions

`postgres.GetContext(ctx)` returns the database handle the context carries: the connection pool, where each statement commits on its own, or an open transaction. A DAO never starts a transaction. It runs in whatever the context holds.

Writes that must land together run in a `transaction.Transactor`. The core operation that needs one takes it as a constructor dependency, and `cmd` injects golib's PostgreSQL implementation. The transactor names no database, so business code says "these writes are one unit" without knowing what stores them:

```go
// internal/core
type SomeService struct {
	dao        SomeServiceDao
	transactor transaction.Transactor
}

err := service.transactor.WithinTx(ctx, func(ctx context.Context) error {
	// every data-access call made with this ctx is part of one transaction
})

// cmd
service := core.NewSomeService(daoSomething, postgres.NewTransactor(nil))
```

- **Core opens a transaction** when two or more DAO calls must succeed or fail together. **`cmd` opens one** for a batch job, such as a rotation or a seed, that must roll back whole. A handler never opens one: a transaction is a persistence concern.
- **Pass the callback's `ctx` down, never the outer one.** A DAO resolves its handle from the context, and the transaction lives on the context the callback receives. An inner call given the outer context runs on the connection pool and commits on its own, while the block still reports success.
- **Call no external service inside `WithinTx`.** An open transaction holds a pooled connection for as long as it lasts. Held through a call to a third party, it exhausts the pool and blocks the reclamation of dead rows. Persist what the call needs, close the transaction, make the call, then open a new transaction to record the result.
- **A nested `WithinTx` joins the transaction in progress**, so a rollback anywhere discards the whole outermost unit of work. An inner operation that treats its failure as recoverable discards its caller's work too, so nest on purpose.
- **Wrap exactly one unit of work.** An insert and the update that depends on it share one transaction. Two unrelated operations, a long computation or file I/O stay outside it.
- **Work that cannot run in a transaction refuses to.** `postgres.InTx(ctx)` reports whether a transaction is open. A DAO that makes an outbound call, or needs a connection of its own, returns an error inside one, as golib's `postgres.Health` does.
- **A lock is a statement of its own, before the write.** A statement reads the data as it stood when the statement started. A lock taken inside the write waits for a concurrent change, then still reads the rows from before it.

Each operation of the template writes once, so none of them takes a transactor. [Go tests](./go-testing.md#core-tests) covers how to test one that does.

## Core

Core holds the business logic: it validates the request, orchestrates DAO calls and returns core models. It knows nothing of transports.

```go
func (service *ItemList) Exec(
	ctx context.Context, request *ItemListRequest,
) (*ItemPage, error) {
	ctx, span := otel.Tracer().Start(ctx, "core.ItemList")
	defer span.End()

	err := validate.Struct(request)
	if err != nil {
		return nil, otel.ReportError(span, errors.Join(err, ErrInvalidRequest))
	}

	if request.Limit == 0 {
		request.Limit = ItemListLimitDefault
	}

	// ...
}
```

### Validation

- **Validate in `Exec`, first.** Where the core layer has a package-level `validate` instance of `go-playground/validator`, it runs before anything derives a value from the request, so later code may assume the tags hold, and a failure joins the shared `ErrInvalidRequest` sentinel. A core without one, such as JSON Keys', writes plain conditional checks with sentinels of its own. Reject blank required strings, zero identifiers, out-of-range values and values outside a known set.
- **A default fills the request field directly**, with no local copy, and only from the zero value. A list's `Limit` is `validate:"min=0,max=100"`, so a negative limit fails rather than falling back to the default page size.
- **A cap on a request field is a validator tag**: `validate:"required,max=2097152"` caps a `json.RawMessage` at 2 MiB, and `validate:"max=500"` caps a slice. When no built-in tag expresses the rule, register one on the package's `validate` with `RegisterValidation`: the validator's `non-standard/validators` package holds `NotBlank` for the `notblank` tag, and a function of your own covers the rest. A cap the schema already holds reuses its value and needs no setting of its own.
- **A cap stays a constant unless planning makes it configuration.** Such a cap is checked in `Exec`, right after `validate.Struct`, since a tag holds only a constant. It returns an error that names the field and unwraps to `ErrInvalidRequest`. A check over a whole document, such as how deep it nests, returns the same error. Rate and concurrency limits stay out of core, as [Request limits](./request-limits.md) describes.
- **A known set is a Go slice behind a custom tag**, never `oneof`, so code and doc comments name the set by one variable. A set a registry already holds validates against the registry.

```go
func ValidateLang(fl validator.FieldLevel) bool {
	return slices.Contains(authconfig.KnownLangs, fl.Field().String())
}
```

### Operations

- **Each operation does one job.** A creation creates what must exist with the new row, and nothing the client can add through another operation next.
- **A write returns only what the client lacks.** It never echoes back large content the client just sent, such as a document body: it answers with the identifiers and timestamps the server set.
- **Sentinels travel up**, wrapped with `%w`, so handlers match them with `errors.Is`. Core re-exports a DAO sentinel the handler maps, in `common.go`.
- **Remap a miss only where a request can cause it.** Once a preflight proved a row exists, a later miss of that row is a plain error, which only a concurrent delete reaches, and a 500 answers it.
- **A preflight repeated across operations becomes a helper** in the layer's `common.go`, such as an ownership check. The helper takes its dependency and an options struct, and opens its own span. Its DAO interface is declared once there and exported, and every operation that runs the preflight types its field and constructor parameter with it. An operation declares its own interface for every other DAO.
- **A rule over a set of values reads one table.** A map from each value to what the rule needs, checked everywhere the rule applies, answers one generic sentinel. A check against one hard-coded value, with a sentinel named after it, turns the next value into a hunt through every file that tested the first. Iterate such a map in sorted order where order shows, since Go randomizes it.
- **The client owns positions.** A create or a move of an ordered row takes the target position the client sends, never an anchor such as "after this row". The client keeps its order in sync, so core reads no neighbor to place the row. A position past the end appends.
- **Keep the last required item by count, read under the lock.** A delete that must leave one item of a kind refuses only when it would remove every remaining one. It reads the count under the parent's lock: read before it, two concurrent deletes could each leave one item and together leave none.
- **Configuration is injected as a concrete struct.** It is static and never needs a mock.

### Batches

When a resource takes batch writes, its single write goes through the batch operation. A create, an update, a delete and a content write each have one core operation and one DAO, both plural, and the single route's handler sends a batch of one. Its 422 names each invalid field as its own body does: `title`, not `items[0].title`. A move stays single: the client chooses how much each request carries and balances its own load.

A batch takes at most 100 items, `validate:"required,min=1,max=100,dive"`, and applies all of them or none. A batch under a parent that holds a configured number of rows is bounded by that cap instead, checked as a configured cap is. A list of IDs adds `unique` before `dive`, a list of items that carry an ID adds `unique=ID`, and a list keyed by a pair gets a unique tag of its own, such as `uniquecells`.

A batch delete or update compares how many rows its DAO returned with how many IDs it named, and answers not-found on a miss. The delete counts inside its transaction, so the miss rolls it back. The update writes nothing on a miss and needs no transaction. [Batch writes](./sql.md#batch-writes) give the statements.

```go
deleted, err := service.dao.Exec(ctx, &dao.ItemsDeleteRequest{IDs: request.IDs})
if err != nil {
	return fmt.Errorf("delete items: %w", err)
}

// A miss rolls the whole delete back.
if len(deleted) != len(request.IDs) {
	return fmt.Errorf("%w: %d of %d items",
		ErrItemNotFound, len(request.IDs)-len(deleted), len(request.IDs))
}
```

## REST handlers

A REST handler decodes the request, calls its core operation, and writes the answer. It is public, so it never leaks internal detail.

```go
var itemGetErrors = httpf.ErrMap{
	core.ErrItemNotFound:   http.StatusNotFound,
	core.ErrInvalidRequest: http.StatusUnprocessableEntity,
}

func (handler *RestItemGet) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	ctx, span := otel.Tracer().Start(r.Context(), "rest.ItemGet")
	defer span.End()

	var request RestItemGetRequest

	err := muxDecoder.Decode(&request, r.URL.Query())
	if err != nil {
		httpf.HandleError(ctx, handler.logger, w, span,
			httpf.ErrMap{nil: http.StatusBadRequest}, err)

		return
	}

	item, err := handler.service.Exec(ctx, &core.ItemGetRequest{ID: request.ID})
	if err != nil {
		httpf.HandleError(ctx, handler.logger, w, span, itemGetErrors, err)

		return
	}

	httpf.SendJSONStatus(w, span, http.StatusOK, loadItem(item))
}
```

- **Map each expected sentinel to its status** with an `httpf.ErrMap` and `httpf.HandleError`. An unmapped error answers 500, and the body carries the status text alone. `HandleError` reports a 5xx on the span, so add no report of your own.
- **A refusal takes the status of its cause.** A request that fails to decode answers 400. One that decodes but fails core validation answers 422. A refusal that depends on stored state, such as a duplicate, answers 409.
- **Decode with golib.** `httpf.DecodeJSON` reads a JSON body, and `httpf.DecodeClosedJSON` also refuses an unknown field, where a dropped field is lost for good. The package's `muxDecoder`, a gorilla/schema decoder, reads query parameters. `httpf.SendJSONStatus` writes the answer.
- **Tag a client-visible detail in the handler.** `httpf.WithTag` adds a tag that `HandleError` sends in the problem body. Only the handler that answers chooses one, as the semgrep rule `a-novel-error-tag-in-handler` checks.
- **A single write and its batch take their own routes**, with the same methods: the singular path acts on one row, and the plural path on a batch. A list stays the plural `GET`.
- **A list of UUIDs in the query needs a converter.** gorilla/schema decodes one `uuid.UUID` through its `UnmarshalText`, but fails a slice of them with "converter not found", so every request carrying the parameter would answer 400. Register one on the package decoder:

  ```go
  var muxDecoder = newMuxDecoder()

  func newMuxDecoder() *schema.Decoder {
  	decoder := schema.NewDecoder()
  	decoder.RegisterConverter(uuid.UUID{}, func(value string) reflect.Value {
  		id, err := uuid.Parse(value)
  		if err != nil {
  			return reflect.Value{} // An invalid value fails the decode.
  		}

  		return reflect.ValueOf(id)
  	})

  	return decoder
  }
  ```

A change to a route's contract also changes `openapi.yaml` and the JavaScript client, as [REST API](./rest-api.md) describes.

## gRPC handlers

gRPC serves only other services, inside the cluster, so a handler can say a little more in a status message than REST would. It still never carries raw database or cryptographic detail.

```go
func (handler *GrpcItemGet) ItemGet(
	ctx context.Context, request *templatev0.ItemGetRequest,
) (*templatev0.ItemGetResponse, error) {
	ctx, span := otel.Tracer().Start(ctx, "grpc.ItemGet")
	defer span.End()

	id, err := uuid.Parse(request.GetId())
	if err != nil {
		return nil, status.Error(codes.InvalidArgument, "invalid item id")
	}

	item, err := handler.service.Exec(ctx, &core.ItemGetRequest{ID: id})
	if errors.Is(err, core.ErrItemNotFound) {
		return nil, status.Error(codes.NotFound, "item not found")
	}

	if err != nil {
		return nil, grpcf.Fault(codes.Internal, "internal error",
			otel.ReportError(span, err))
	}

	return &templatev0.ItemGetResponse{Item: itemToProto(item)}, nil
}
```

- **Embed the generated `Unimplemented<Service>Server`** of the service's proto package, imported under its versioned alias.
- **Map each core sentinel to a code** with `errors.Is` and `status.Error`. Inside `status.Errorf`, format with `%v`: a status error does not unwrap, so `%w` misleads.
- **Answer a server fault with `grpcf.Fault(code, msg, cause)`.** The caller receives the status alone, and the fault keeps its cause for the server span's `error.type`, as [Go telemetry](./go-telemetry.md#transport-spans) explains. A bare `status.Error` wraps nothing, and gives every fault of a method the same type.
- **Answer `Unavailable` only for a call that did not run.** In-cluster callers retry it on another pod, so a handler that has had an effect answers `Internal`, as [Request limits](./request-limits.md#grpc) explains.
- **Convert between proto and core models in the handler.** [Protobuf](./proto.md) covers the messages themselves.

## Security

- **Validate in core.** A handler rejects only input it cannot parse, such as a malformed UUID. Input that parses but is wrong, such as a blank required string or a value out of range, fails core validation with `ErrInvalidRequest`. Bound every length that feeds storage or another system.
- **Build no SQL from strings.** Every query is an embedded `.sql` file run with parameters.
- **Disclose no error detail.** A REST body carries the status text, never `err.Error()`. A structured body counts too: a health report carries `up` or `down` and at most a stable error code. A wrapped database error routinely names hosts, ports and schemas, so one `err.Error()` on a downed dependency hands the topology to anyone. Log and trace the full error, and return only the public shape. Richer detail goes on a separate, authenticated route.
- **REST is public, gRPC internal.** Anything in a REST response may reach an end user or an intermediary's logs, so return only what the client is entitled to. External traffic goes through REST, and gRPC is never exposed to the internet.
- **A security gate never turns itself off on empty configuration.** An unset issuer, caller list or key stops the process at startup, and only an explicit opt-out that production never sets starts it without the gate, as the [service-token gates](#service-token-gates) do. Infra refuses a production workload that sets `SERVICE_ISSUER_OPTIONAL`.
- **Handle secrets as [Go](./go.md#secrets) requires.**

## The Go client

`pkg/go` exists when another service calls this one. It exports the smallest surface its callers need, follows the naming and interface rules of `internal`, and leaks no implementation detail. `NewClient` sets up the connection and returns a `Client` interface. The request and response types are aliases of the generated protobuf types, so callers never import the service's internal packages.

- **The client traces its calls.** `NewClient` prepends `grpc.WithStatsHandler(otelgrpc.NewClientHandler())` to the caller's dial options, so every call opens a client span and sends the caller's trace context. Consumers trace with no wiring of their own and never add a second handler. A client test calls an in-process server with a caller span in its context, and asserts that the received `traceparent` carries its trace ID: without the handler, each server starts a new trace, and no other check notices.
- **A client whose requests can exceed 256 KiB raises gRPC's retry buffer** to its receive limit, with `grpc.MaxRetryRPCBufferSize` beside `grpc.MaxCallRecvMsgSize` in its default call options. gRPC keeps 256 KiB of a call for a retry by default. A larger call, once sent, is never retried, so golib's in-cluster connection cannot move it to another pod when a full server refuses it. The connection then holds each request in memory until the server begins its answer.
- **The client imports no `core`, `dao` or configuration package.** Every package it imports joins each consumer's binary and runs its initialization there. A type the client shares with the service lives in a leaf package, such as the generated protobuf code or a package under `internal/models`. A client test lists the client's dependencies with `go list -deps` and fails on any other internal package, as the template's `Success/DependencyBoundary` case does.

## Change a service layer by layer

A change to a service runs from the data up to the API. Each layer depends on the contract of the one below, so the work splits along those contracts.

### Read before you change

Read the code the change touches before you plan it: the production files of every affected layer, their tests, which document the contract, and the migrations the change builds on. A plan built on guessed signatures or error types wastes its reviewer's time.

### Find the layers a change touches

Trace the change from the data to the API surface, and decide for each layer whether it must change:

| Layer         | Changes when                                               |
| ------------- | ---------------------------------------------------------- |
| Schema        | The data model gains, loses or changes a column or a table |
| DAO           | A query changes or a new one is needed                     |
| Core          | Business logic, error cases or orchestration change        |
| gRPC handlers | An RPC is added or changes behavior                        |
| REST handlers | An endpoint is added or changes behavior                   |
| Proto         | A gRPC message or service changes                          |
| OpenAPI       | A REST endpoint's contract changes                         |
| `pkg/go`      | The exported Go client changes                             |
| `pkg/js`      | A REST endpoint's contract changes, with OpenAPI           |

`openapi.yaml`, the REST handlers and the JavaScript client are three forms of one contract. A change to one changes all three in the same feature, and a pull request that leaves one behind says why.

Prefer an additive change, such as a new optional field, a new endpoint or a nullable column, to a change of existing behavior. A change that makes existing callers fail without a change on their side is breaking, as [What breaks a caller](./api-contracts.md#what-breaks-a-caller) lists, and ships as [Versions](../process/versions.md) describes.

### Split the work into layer branches

While you draft, change every layer you need together to prove the behavior. Once the direction is agreed, publish the work as one branch per layer boundary. A finished branch is the smallest unit that compiles on its own, passes `a-novel test --type=go -y`, and can be reviewed alone. The branches follow the dependency chain, bottom up:

1. Schema, as a migration: nothing else is written until the schema exists.
2. Proto, when the gRPC surface changes: the DAO and the handlers depend on it.
3. DAO: core depends on its interface.
4. Core: the handlers depend on it.
5. Handlers, gRPC and REST: the Go client depends on the gRPC handler.
6. `pkg/go`, on the gRPC contract.
7. OpenAPI and `pkg/js`, on the final REST contract, always together.

Skip a layer the change does not touch: a new core method and its handler start at step 4. The order follows dependencies, not the schedule. Once the contract a later layer consumes is settled, such as the proto or the OpenAPI spec, write that layer in parallel: OpenAPI and `pkg/js` need not wait for the handlers' tests.

One branch is enough when the change touches one layer, or the OpenAPI and `pkg/js` pair, with no migration and no proto change. A round of improvements with no change of behavior, such as a multi-layer bug fix, added tests, docs or cleanup, also stays on one branch.

Branch from the default branch whenever you can, and from a parent branch only when the work cannot compile without it. [Git](../process/git.md) covers branch names and commits: each branch lands as one signed commit, with its tests and generated files.

```bash
git switch master
git switch -c feat/<area>/<description>

# A branch that needs its parent's changes
git switch feat/<parent-area>/<parent-description>
git switch -c feat/<area>/<description>
```

### Commit generated code with its cause

After a proto or interface change, run `pnpm generate:go`. It regenerates the protobuf code in `internal/handlers/protogen` and the mocks in `internal/core/mocks` and `internal/handlers/mocks`. It also records the migration snapshots against the service's database. Start the database first, as [Test the migrations](./migrations.md#test-the-migrations) shows. Commit the generated files in the same commit as the change that required them.

### Test a stack of branches

Build each branch and run its focused tests. Then run the full affected suites once, on the top branch, before you push the stack. CI runs them again on every pull request.

### Change an earlier branch

When a review asks for a change to a branch that already has children, make the change on that branch, then rebase each child onto it:

```bash
git switch feat/<parent-area>/<description>
git add <files>
git commit -m "fix(<area>): <what changed>"

git switch feat/<child-area>/<description>
git rebase feat/<parent-area>/<description>
# resolve any conflict, git add it, then:
git rebase --continue
```

With several dependent branches, rebase the shallowest first: the direct child onto the updated parent, then its own children in order. Each branch moves once. Rebase rather than merge the parent in, which adds noise to the history and makes the final pull request harder to review.

### Quick triage

| Request                                  | Layers, at minimum                                           |
| ---------------------------------------- | ------------------------------------------------------------ |
| A new gRPC RPC                           | Proto, handler, `pkg/go`                                     |
| A new REST endpoint                      | Handler, OpenAPI, `pkg/js`                                   |
| A new column, or new data to store       | Migration, DAO, core                                         |
| A change to what an existing API returns | Possibly breaking: flag it in the issue                      |
| A removal                                | Breaking: agree on it with the maintainers first             |
| An internal change, with no API change   | Core or lib, likely one branch                               |
| A bug in existing behavior               | The failing layer, with a test of its contract               |
| "A client should be able to do X"        | Start from that client, `pkg/go` or `pkg/js`, and trace down |
