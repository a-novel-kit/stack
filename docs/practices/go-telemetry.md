# Go telemetry

Telemetry lets you follow one user action through every service it reaches, as one trace. Each fact is recorded once, on the span that first learns it, so a trace stays readable and costs little to keep. Reporting follows OpenTelemetry's [recording-errors guidance](https://opentelemetry.io/docs/specs/semconv/general/recording-errors/). golib's [`otel`](https://pkg.go.dev/github.com/a-novel-kit/golib/otel) package holds the helpers, and its presets pick the backend from the environment.

## Spans

Every operation of a service's dao, core and handlers layers opens a span when it starts and ends it with the function:

```go
ctx, span := otel.Tracer().Start(ctx, "dao.PgItemGet")
defer span.End()
```

- **A function that takes a context opens a span.** The semgrep rule `a-novel-must-open-span` requires one in every function of those three layers that takes a context. A function without one hides its work and folds its latency into its caller.
- **A helper that can fail takes the context**, even when it needs it for nothing else, so its failure lands on a span of its own. A helper that cannot fail takes no context and opens no span.
- **`internal/lib` opens no span.** It is tooling rather than a layer, so the layer that calls a `lib` function reports its errors.
- **Constructors and config loaders open no span.** Only an operation that does real work gets one.
- **A closure that takes the context belongs to its operation's span**, such as a `WithinTx` body, so it stays a closure, as [Go](./go.md#declarations-outside-control-flow) explains.
- **A lazy iterator opens a sub-span of its own.** An operation that returns an `iter.Seq2` does its work later, as the caller reads it, after the operation's own span ended. The iterator opens a sub-span, such as `core.GenerationStream(events)`, and reports there the error that ends it.

## Span names

A span is named `<layer>.<identifier>`:

| Layer   | Rule                                 | Type             | Span              |
| ------- | ------------------------------------ | ---------------- | ----------------- |
| Handler | Drop the protocol prefix of the type | `RestJwkGet`     | `rest.JwkGet`     |
| Handler | Drop the protocol prefix of the type | `GrpcClaimsSign` | `grpc.ClaimsSign` |
| DAO     | Keep the storage prefix              | `PgJwkSearch`    | `dao.PgJwkSearch` |
| Core    | Keep the type name                   | `JwkSearch`      | `core.JwkSearch`  |

The handler prefix already names the protocol, so `rest.RestJwkGet` says it twice. A sub-span, for a private step, appends the step in parentheses: `rest.JwkGet(parseID)`. golib's `httpf.Health` names each probe's span that way, as `rest.Health(client:postgres)`.

golib's router names the server span of each REST request after its route, as infra's [Grafana coverage](https://github.com/a-novel/infra/blob/master/docs/grafana.md#what-covers-a-workload-by-itself) explains.

## Reporting errors

A trace already links its spans, so each failure is described once, on the span where it starts.

- **Every failed operation reports its error on its own span**, whether it raises the error or passes it on. `otel.ReportError(span, err)` marks the span failed and returns the error, so it fits in a `return`:

  ```go
  entity, err := service.dao.Exec(ctx, &dao.ItemGetRequest{ID: request.ID})
  if err != nil {
  	return nil, otel.ReportError(span, fmt.Errorf("get item: %w", err))
  }
  ```

- **The first span to report an error describes it.** Each span it then passes through takes the `Error` status alone. The mark survives wrapping, so compare a reported error with `errors.Is`, never `==`.
- **Success records nothing.** The status stays `Unset`, and the function returns its value directly.
- **A handled error is not a span error.** An operation that recovers and completes, after a best-effort cleanup failed for example, records nothing: the child span that failed already holds the error. Log only what needs an operator and no span records.
- **Write no span events.** OpenTelemetry is deprecating them, and a progress marker or an exception event repeats what the span's status and duration show.

Whether an error is expected is never a property of the error value. A function with a span never returns an error bare, as in `return nil, ErrItemNotFound`. A helper that reports only "unexpected" errors, keyed on a list of known sentinels, hides real failures.

Spans are independent. A child span ending `Error` leaves its parent untouched, and `ReportError` ends no span: the deferred `End` does. Here is how a failure lands on each layer:

| Layer                 | Reports                                                                                                              |
| --------------------- | -------------------------------------------------------------------------------------------------------------------- |
| DAO                   | Every failure, not-found included, after joining the domain sentinel. Whether a miss is benign is the caller's call. |
| Core raising an error | Its own sentinel, such as a failed validation, on its span with the description.                                     |
| Core passing one on   | The error from its DAO or sub-service. Its span takes the status, and the description stays on the child.            |
| REST handler          | Nothing of its own: `httpf.HandleError` reports, as [Transport spans](#transport-spans) describes.                   |
| gRPC handler          | A server fault through `grpcf.Fault`, and nothing for a client error.                                                |

A lookup behind a deliberate 404 then ends its DAO and core spans `Error`, while the handler span stays `Unset`. Those spans answer "did this operation fail". The "is the service broken" view reads the server span's status code instead. To watch a spike of one security sentinel, such as a wave of invalid signatures, use a counter or an audit log rather than span status.

## Transport spans

A transport handler's span fails only on a server fault, as the OpenTelemetry HTTP and gRPC server conventions say. A client error is the caller's mistake, which the server answered correctly.

- **REST.** `httpf.HandleError` marks the span failed for a 5xx and leaves a 4xx unset. Add no report of your own on a path that goes through it. A handler that writes its own error status reports only a server fault's cause.
- **gRPC.** A handler answers a server fault with `grpcf.Fault(code, msg, otel.ReportError(span, err))`. The caller receives the code and the message alone, and the fault keeps its cause for the server span's `error.type`, which Grafana's fault alerts group by. golib's server records a call that ends with `Internal` or `Unavailable` as a fault. A client-error code, such as `InvalidArgument` or `NotFound`, goes out through `status.Error` with no report. The code to choose is in [Go services](./go-services.md#grpc-handlers).
- **A gRPC stream whose caller left** returns `status.FromContextError(ctx.Err()).Err()` before mapping its error. The departure cuts the upstream read the stream forwards, which would otherwise map to a server fault.

## Attributes

Name an attribute after the data, as `<entity>.<field>`: `item.id`, `key.usage`, `key.expires_at`. The Go variable that holds the value never names it, so `request.Jwk.ID` is wrong.

Set each fact once, on the first span that learns it:

- A request input goes on the outermost span that receives it, so a DAO does not repeat its caller's input.
- A result goes on the innermost span that produces it, so a core span does not repeat its DAO's row count.
- A shared operation called from several parents keeps an input one of them lacks.

Leave out constants, configuration values, and timestamps the span's own timing already gives. Record identifiers, never credentials, as [Go](./go.md#secrets) requires.

## Traces across processes

One user action is one trace, from the platform's server to the last service it reaches.

- **Incoming calls** continue the caller's trace with no code of yours: golib's presets install the W3C Trace Context propagator, and the `otelhttp` and `otelgrpc` server instrumentation reads it.
- **Outgoing calls** carry the trace through their client. A gRPC call goes through the callee's [Go client](./go-services.md#the-go-client), which traces its connection. An HTTP call goes through `httpf.NewPoolClient`, which does the same with `otelhttp`.
- **Deferred work** links to the request that created it. Work that something else runs later, such as a sweep or a queue consumer, stores the creating request's `traceparent` with the work item. Inject it through `propagation.TraceContext{}` rather than the global propagator, so baggage stays out of storage. The span that runs the work links to it with `trace.WithLinks` instead of taking it as its parent, which would stretch the original trace over the work's whole life. Skip the link when the work runs inside the creating trace. GenAI's `core.GenerationCheck` is the reference.

## Export

The servers export over golib's `otelpresets.OTLP`, configured by the standard `OTEL_EXPORTER_OTLP_*` and `OTEL_SERVICE_NAME` variables. The preset sets no exporter option of its own, so the backend changes with the variables alone. A service's README lists the variables it reads.

`otelpresets.LoadTelemetry` picks the exporter and the loggers that match it. A service loads it once, in its environment package, and its app config takes the exporter and the three loggers together:

| `OTEL` | `OTEL_EXPORTER_OTLP_ENDPOINT` | Exporter   | Loggers                   |
| ------ | ----------------------------- | ---------- | ------------------------- |
| unset  |                               | `Disabled` | terminal                  |
| set    | unset                         | `Local`    | terminal                  |
| set    | set                           | `OTLP`     | through the OTLP exporter |

- **Read `OTEL_EXPORTER_OTLP_*` without the service's prefix.** The OpenTelemetry SDK reads them unprefixed, and so does `LoadTelemetry` for the endpoint, so the endpoint it checks is the one the exporter uses. `OTEL` itself takes the prefix, like every variable of the service.
- **Leave the liveness path untraced.** golib's router does it under every preset: the probe opens no trace, its handler's span included.
- **Write no request or call log.** The server span records each request and call. Under `OTLP`, `LoadTelemetry` returns no HTTP logger, and a gRPC logger that logs only a recovered panic.

## Faults in Grafana

Alloy gives each server span and each root span an outcome, which Grafana's dashboards and alerts read: a fault to fix, a transient failure to watch, the caller's own mistake, or success. The [alerts runbook](https://github.com/a-novel/infra/blob/master/docs/runbooks/alerts.md) lists which codes make each outcome. A fault's `error.type` names the innermost error it wraps, which the fault alerts group by. A migrations binary records none.

- **golib records the servers' faults**: a 5xx through `httpf.HandleError`, a gRPC call that ends with `Internal` or `Unavailable`, and a panic in a handler or under `otel.RecoverPanic`, which also logs the panic's type and stack. A handler adds no record of its own, and a 4xx it handled is never one.
- **A failure to serve ends the process.** A serve failure, or a drain past its budget, returns from `httpf.ListenAndServe` or `grpcf.ListenAndServe`, and `main` exits with it. The pod restarts, which Grafana's Health dashboard counts.
- **Work that outlives its request records its own failure**, since no server span sees it fail. Each run is the root of its own trace, opened with `trace.WithNewRoot()`. A failure sets `otel.ReportError(span, err)` and `span.SetAttributes(otel.ErrorType(err))` on that root, as golib's `worker.Poll` does. A job that waits for that work records the result on the job's root instead.
- **A job's root span carries the job's failure.** The job runs its work with `worker.Run(ctx, "job.<Name>", fn)`, which opens the root span, records a failure on it the same way, and returns it to `main`. `main` exits non-zero after the deferred flush, so the Kubernetes Job fails too. The job's setup, such as loading a key or connecting to the database, runs inside `fn` and returns its error rather than panicking past it. A usage error, such as an unknown operation, records nothing.
- **A process flushes its telemetry on exit.** A server passes `otelpresets.ServerFlushTimeout`, 2 seconds, to `LoadTelemetry`. A job passes `otelpresets.JobFlushTimeout`, one minute: a job often ends within milliseconds, so every span and log leaves in that exit flush, and the SDK gives the spans, then the logs, 30 seconds each.

A new service joins the dashboards on its first deploy. Its thresholds, its Services tab and the alerts on its promises come in an infra pull request, and a release that renames a span, an attribute or a table updates them in the same train, as infra's [Grafana coverage](https://github.com/a-novel/infra/blob/master/docs/grafana.md) describes.
