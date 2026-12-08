# Request limits

Every service bounds what one caller can consume, in its own code, so a limit is reviewed with the route it guards. A limit protects the service's resources and its users: a flood from one address, a password guessed by brute force, a mailbox flooded with sign-up mail, a paid provider drained by one account. golib's `httpf` carries the standard setup. Its router applies the body limit, reads the visitor's IP and caps each visitor's rate, and `httpf.Limits` builds the stricter limits a route adds.

## Decide on every route and method

Each REST route or gRPC method you add or change gets one of these, decided with the code it guards:

| Kind     | For                                                          | Limits                                                                                                                          |
| -------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Standard | Reads and cheap writes                                       | The router's per-visitor rate on REST, grpc-go's 4 MiB message size on [gRPC](#grpc)                                            |
| Strict   | A route that issues tokens, checks a password or sends email | [Strict limits](#strict-limits) on top of the standard rate                                                                     |
| Costly   | A call to a paid provider, or heavy CPU or memory            | A strict per-caller rate and a [concurrency gate](#costly-routes) on REST, a call cap sized to its peak memory on [gRPC](#grpc) |

When legitimate traffic hits a limit, change its default in the service's `env.go`, with the reason beside it. A test that hits a limit runs with [the test stack's limits off](#standard-limits), and the limit stays.

## Standard limits

- **Body.** `REST_MAX_REQUEST_SIZE` caps a request body at 16 KiB by default, and an oversized body answers 413. chi cannot raise the router's limit for one route, since the outer reader always stops first. A route that needs more sits outside the router's limit, in a group with its own `RequestSize`.
- **Rate.** The router caps each visitor at `REST_RATE_LIMIT` on each route, `5/1s` by default, every route but the liveness ping (`REST_LIVENESS_PATH`). It counts per method and route pattern, so every value of a path parameter shares its route's budget.
- **Refusal.** A limited request answers `429` with `Retry-After`. Document that answer on every limited route of the [REST contract](./rest-api.md).
- **Test stacks.** `REST_RATE_LIMITS_ENABLED=false` turns the rate limits off for a local test stack, whose suites send bursts from one address. Production never sets it, and infra refuses a workload that does.

## The caller

A limit counts per caller, keyed by the most specific identity the request proves:

- **The signed-in user** when the limit runs after the authentication middleware, from the verified claims. Authentication's Go client exports this key as `serviceauthentication.CallerKey`.
- **The API key** when the limit runs after JSON Keys' API key gate, from the verified key. JSON Keys' Go client exports this key as `servicejsonkeys.APIKeyKey`, which counts a request no key signed by its visitor IP.
- **The visitor IP** otherwise, with an IPv6 address counted per /64, the block one client usually controls. An anonymous token is never a key, since anyone can mint another.

The platforms call services from their own servers, so the TCP peer of a service is the platform. A platform sends the visitor's IP in `X-Client-IP`, and `REST_CLIENT_IP_HEADER` names that header. Name it only where IAM or a NetworkPolicy admits no caller but the platforms: anyone else could forge a fresh budget per request.

## Strict limits

A route that issues tokens, checks a password or sends email adds strict limits to the standard rate:

- one per caller, so one visitor cannot farm tokens or mail;
- one per target account, keyed by the email in the body, trimmed and case-folded, when the route sends mail or checks a password. Many callers then cannot gang up on one mailbox or account.

Every rate or concurrency limit is configuration, like a timeout: an environment variable with its default in `env.go`, never a number in a middleware. A rate is an `httpf.Rate`, written `<requests>/<window>`, such as `3/5m`, in its variable and in its default:

```go
// RestRateLimitStrictDefault caps anonymous tokens per caller.
var RestRateLimitStrictDefault = lo.Must(httpf.ParseRate("3/5m"))

var RestRateLimitStrict = config.LoadEnv(
	getEnv("REST_RATE_LIMIT_STRICT"),
	RestRateLimitStrictDefault,
	httpf.ParseRate,
)
```

The service's limits file names each policy once, built on `httpf.Limits.By` with a caller key, or with `httpf.BodyKeyRate` for a target named in the body. It exposes one named middleware per family of routes, built once from the configuration, so the route table mounts each with chi's `With` and keeps one line per route:

```go
r.With(limit.Login).Put("/", handlerTokenCreate.ServeHTTP)
```

The constructor names every limiter as a local first, then composes the families from those names, as in `Login: chi.Chain(loginBurst, login, loginEmail).Handler`. One limiter may serve several families: `By` counts per route, so the families never share a budget. Authentication's `internal/handlers/middlewares/rest.limit.go` is the reference, and its README lists its defaults.

A key or a gate another service could use belongs in golib, or in the Go client of the service that owns what it reads, never in the service that uses it.

## Costly routes

A route that calls a paid provider or spends heavy CPU or memory gets limits as strong as the sign-in routes: a strict per-caller rate, and a concurrency gate sized to the instance's memory, also read from the environment. Two gates exist:

- **`httpf.LimitConcurrency` on the route** answers a request beyond the gate with 429 and a one-second `Retry-After`. Test stacks never turn it off.
- **A semaphore around the costly work**, when that work runs below the handler, makes an excess call wait for a slot rather than refuse it.

Size a CPU-bound gate to the CPUs, `runtime.GOMAXPROCS(0)`: more concurrent work adds memory but no throughput. Authentication's `ARGON2_MAX_CONCURRENT` runs one password hash per CPU by default, as Keycloak does, each taking 64 MiB.

## Counting across pods

A limit that guards a pod's own resources counts in that pod, even when the service names a store: the router's per-visitor rate, each concurrency gate and the gRPC call cap. N pods give a visitor N times `REST_RATE_LIMIT`, and run N times `ARGON2_MAX_CONCURRENT` hashes at once.

`httpf.Limits` counts through a shared store when the service names one, so every pod spends one budget per strict limit:

- **The store** is a Valkey or Redis server named by `REST_RATE_LIMIT_STORE_ADDR` (`host:port`), `REST_RATE_LIMIT_STORE_USERNAME` and `REST_RATE_LIMIT_STORE_PASSWORD`. An empty address keeps the counters in the process. The keys name the route and the caller, so each service needs a store of its own.
- **A store that fails a command, or takes over 100 ms to answer,** sends the limit back to counting in the pod until it answers again. Each budget then counts once per pod, and every request counted that way carries `rate_limit.local=true` on its server span. The store never refuses a request.
- **The store's ACL user** needs only `MGET`, `MULTI`, `INCRBY`, `EXPIRE`, `EXEC` and `PING` on the `httprate:*` keys. The client logs in with `HELLO` alone, which needs no grant.
- **A service whose strict limits must be exact** runs one pod until it counts through a store. A store serves only a limit that must hold across pods. Authentication counts through its own store and runs several pods.

Infra's [architecture](https://github.com/a-novel/infra/blob/master/docs/architecture.md#cluster) describes the counter stores production runs.

## gRPC

gRPC servers are internal. Only A-Novel services call them, each proving its identity with a service token, and network policies admit only declared callers. Per-caller rates therefore stay at the edge, on the REST routes that see visitors. A per-user cap on a costly call belongs in core, where the user is known. A server keeps grpc-go's default 4 MiB message size unless its payload ceiling needs more, as GenAI's does. Its client then raises `MaxCallRecvMsgSize` to match, as [the Go client](./go-services.md#the-go-client) describes. A server with a costly method also bounds its calls in flight, per instance:

- **Server cap.** `grpcf.NewCallLimit`, from `GRPC_MAX_CONCURRENT_CALLS`, caps the calls one instance runs at once, health checks aside. Size it so the cap times one call's peak memory fits the container's memory limit. Infra sets it beside `GOMEMLIMIT`. Pass the `CallLimit` to `grpcf.NewGRPCServer` as an extra option.
- **Refusal.** A full server refuses a call with `UNAVAILABLE` before reading it. In-cluster callers retry `UNAVAILABLE` on the next pod through golib's service config, so a refusal moves the call rather than failing it.
- **The retry rule.** `UNAVAILABLE` means the call did not run. A handler that has had an effect, such as a write, a paid call or an email, answers another code, or the caller's retry runs the effect twice.
- **Scaling.** A service whose calls mostly wait, so its CPU never shows its load, serves the cap's gauge, `grpc_server_calls_in_flight`, on a metrics server of its own at `METRICS_PORT`, since a `CallLimit` is also an `http.Handler`. Infra then scales the service on its calls in flight, as GenAI does.
