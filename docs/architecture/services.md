# Services

The A-Novel backend is a set of isolated **services**. Each owns one slice of the product, runs on its own, and is reached only through its **API**. Every service shares one anatomy, so you find the same shape in each.

## Services and domains

A service is bounded by its **domain**, a cohesive area of the product. A domain follows the product capability it serves, never the technology behind it. Take the features that always change together and make no sense apart: that set is a domain. A service owns exactly one.

A domain's edge falls where ownership of a result changes hands. A feature joins the domain whose result it produces, however different its work looks. Forking a story looks like a feature of its own, but its result is a story, so it belongs with whoever owns stories. Publishing consumes a finished story and produces a published release that it alone owns, so it stands apart. A boundary that only separates two activities on one result is false, and undoing it later costs a network hop or a migration. The same rule cuts a module inside a service.

A service is not a single program. It is the whole bounded **environment** for its domain: the **APIs** that expose it, the **jobs** that maintain it, and the **infrastructure** it runs on, such as its database. The API is the only way in, and nothing else reaches inside. In production, each service gets its own namespace on the cluster, with its own identities and its own database.

A service should be **self-contained**, able to serve its features from end to end on its own. Owning a whole domain makes that possible.

> A domain split across many small services needs a gateway or an orchestrator to stitch them back together, plus a sync bus such as Kafka to keep them aligned. One endpoint becomes a pipeline of services. Owning the domain keeps that endpoint a single, layered call.

Services therefore start large and split later. They are closer to **macro-services** than to micro- or nano-services.

A **technical concern** earns its own service only when it is large enough _and_ shared across several services. Such a service mostly exposes **internal APIs**: it exists to be called by other services, not by external clients. JSON Keys, which holds every signing key, is one.

## Interacting with a service

A service is reached through its **API**, the request and response contract it publishes for callers. The API is the service's promise to the outside world, and the [layers inside the service](#inside-a-service-layers-and-contracts) keep that promise. The protocols that carry the API are an [implementation detail](#implementation-details).

- A **client package** wraps an API for one programming language, so callers need not declare the contract again. It bundles the code to call the API, generated or written by hand, and can add helpers, such as the authentication service's permission middleware. It is the same API, bundled, and never a second contract. Services import the Go package, and platforms the JavaScript one.
- A **job** is a one-off run that acts _on_ a service rather than serving a request (see [Jobs](#jobs)).

A platform calls the services from its own server, never from the browser. [Client and server boundary](./client-server-boundary) covers where logic sits between a platform and a service, and [API contracts](../practices/api-contracts) how the specification, the server and the client packages stay in step.

## Authentication and authorization

Most APIs are not open. A caller must prove **who it is** (authentication) and be allowed the operation it asks for (authorization). A small shared backbone solves both once for every service.

- A **session** is a pair of JSON Web Tokens. A short-lived **access token** authorizes individual API calls. A long-lived **refresh token** mints a new pair when the access token expires. A caller therefore authenticates once and rolls its session without sending its credentials again. The **authentication service** owns identities and issues both tokens.
- **Signing is centralized.** JSON Keys holds the keys and signs every token. No other service keeps a signing key, not even the one issuing tokens. JSON Keys rotates its keys on a schedule and publishes their **public** half, so a token stays verifiable across a rotation while the private key never leaves the service.
- **Authorization is local.** A token carries the caller's **role**, which maps to a set of **permissions**. A service mounts the authentication service's [client package](#interacting-with-a-service) as middleware. The middleware verifies the token against the public keys JSON Keys publishes, which it caches, and checks the route's required permission. A network round trip happens only to refresh a session or change an identity.
- **Services authenticate each other** with service tokens. A service token is a Kubernetes service-account token bound to the audience of the service it calls. The callee verifies it against the keys the cluster publishes, and admits only the callers it allows.
- An **API key** authenticates a system rather than a person. It is a key pair made for one purpose, whose owner alone holds the private half. JSON Keys serves the public half, and a service gates its routes by the permissions that purpose grants.

The authentication service is therefore consumed as a client package, and JSON Keys is an [internal API](#services-and-domains) behind it. A service's own `CONTRIBUTING.md` records how it uses this backbone, such as which permission guards which route.

## Inside a service: layers and contracts

A request enters through the API and is **dispatched down the service's layers in order**: each layer does its part, then the response flows back up.

```txt
  caller ──► API ──► layer ──► layer ──► layer        request down, response back up
```

The **layer order** is fixed. A layer answers to the one above it and calls the one below it, and no layer is ever skipped. Components of one layer may also call each other **sideways** to share logic, as the core often does.

| Layer       | Role                                                                                                                                                                       |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Handler** | The **translation layer**: it parses an incoming, serialized API call into the internal types the layers below use and turns their answer back into a serialized response. |
| **Core**    | The **logical layer**: it turns a domain feature into running code, calling the layers below as dependencies.                                                              |
| **DAO**     | The boundary to an **external storage source**: a database, a cache server, or any store that lives outside the program's own memory.                                      |

Some modules, such as configuration and local helpers, sit outside the layers.

### Contracts: external and internal

Layers and services communicate only through **contracts**, of two kinds:

- An **external contract** (a service's API) is **serialized** into a standard format (OpenAPI, protobuf) so it can travel over a network nobody controls. The receiver **parses** a serialized value into native types before using it.
- An **internal contract** (between a service's layers) is expressed in the **implementation language** directly, usable without parsing but meaningless off the machine.

Internal contracts are shaped by **models**: the equivalent of an API's request and response, but in the layer's own language.

### Layering rationale

Layers separate concerns by how controllable they are. A **low** layer holds simple logic but little control over its surroundings. It sits against the uncontrolled outside: a wire format, a database or a provider. A **high** layer holds the complex logic and can **mock** the layers beneath it, so a test controls its whole environment. Each layer is then testable in the way that suits it: a low layer for its narrow logic, a high layer with everything below it mocked. The layering follows [The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html).

### A service is also a caller

A service also **calls** other APIs: a sibling service, a database or a mail server. These calls **sit outside the layer hierarchy**. Any layer may make one where its work needs it, within that layer's boundaries.

## State and data

A service holds two kinds of information.

- **Data** is what a service is _about_: the domain records it stores and serves. The service works on its data while serving requests. More data does not change how it behaves.
- **State** is the smaller set of facts that decide _how_ a service behaves and what it can do, such as configuration, a feature flag, a signing key, an elevated user or the schema version. State may sit in the database next to the data, or in memory. Changing data is the service doing its work. Changing state changes the work itself.

### Keep servers stateless

A server keeps nothing between requests beyond what its service stores. Every replica then answers any request the same way, so a server scales to any number of replicas behind a load balancer.

Some needs cannot be met without memory between requests, as a per-user rate limit cannot. Sessions, replay caches and in-process counters are the usual cases. Each must be stored, shared across replicas, expired and recovered. When a stateless path exists, take it: derive the answer from what the request carries, such as a signed token, or from the data the request already reads or writes. A design that keeps such memory names the need that requires it.

## Jobs

A **job** changes a service **out-of-band**, outside the request flow. An API call changes data or state while serving a caller, and a job does so with no caller involved:

- Its call is **intentional**: an operator or a schedule triggers it, not an external actor's request.
- It runs **once**, to completion, and exits.
- Its role is to **establish or maintain the ground a service runs on**: applying a schema **migration**, seeding or correcting state, rotating keys, or running a scheduled cleanup.

A job never serves a request, and no caller waits on its result. Work that answers to a caller belongs in the API.

## Runnable units

A service compiles to several small binaries, each a **target**: the unit built, started, and supervised on its own. A target is either:

- a **server**, which stays up. Most servers serve an API. A few run a background loop instead and answer only health probes, as the `sweep` target of `service-genai` does.
- a **job** (see above), which runs once and exits.

In production, the infrastructure runs a server as a scaled workload and a job as a Kubernetes Job or CronJob. On your machine, the `a-novel` CLI starts targets by the same names, as [Run services](../cli/services) shows.

## Implementation details

The concepts hold whatever tools implement them. A-Novel's current choices are:

- **[Go](https://go.dev/)** is the implementation language; the internal contracts between layers are Go interfaces and types.
- **[OpenAPI](https://www.openapis.org/)** describes the public REST API; **[gRPC](https://grpc.io/)** with **[protobuf](https://protobuf.dev/)** the internal one, and the proto file generates the gRPC server and its client.
- **[Postgres](https://www.postgresql.org/)** backs the DAO. Each query is plain SQL in a file of its own, run through the **[bun](https://bun.uptrace.dev/)** client. Schema changes ship as ordered **migrations**.
- **Environment variables** configure a deployment. Static policy, such as a permission map, ships embedded as **[YAML](https://yaml.org/)**.
- **[OpenTelemetry](https://opentelemetry.io/)** traces every layer.
- Services publish container images to the **[GitHub Container Registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry)**, and a-novel/infra runs them on a GKE cluster.

### Code structure

The layers map to the same Go packages in every service, so a contributor finds the same shape in each. Only the domain resource differs.

- **`internal/dao`**: the DAO layer. Each query is a `.go` file that embeds the `.sql` file of the same name.
- **`internal/core`**: the core layer; one file per feature. Each feature **owns the interface of the dependency it calls**: a `<Feature>Dao` Go interface such as `JwkSelectDao`, held in a `dao` field, while `internal/dao` provides the implementation. The core depends on a contract it defines, never on the database package, so a high layer can mock everything beneath it (see [Layering rationale](#layering-rationale)).
- **`internal/handlers`**: the handler layer; `rest.*` files serve the REST API, `grpc.*` the gRPC one.
- **`internal/config`**, **`internal/models`** and **`internal/lib`**: the modules outside the layers. `internal/models` holds the schema migrations, the proto files and any model several packages share.
- **`cmd/<target>`**: one `main.go` per [target](#runnable-units), a server or a job.
- **`pkg/go`**, **`pkg/js`**: the [client packages](#interacting-with-a-service), one per language the service's callers use.

The test mocks of the Go interfaces between layers are **generated**. A service's own `CONTRIBUTING.md` maps these packages to its concrete resource and files.

## Practices

Each part of a service has its own practice page:

- [Go services](../practices/go-services): each layer's files, types and wiring.
- [Go telemetry](../practices/go-telemetry): spans, errors and attributes.
- [SQL](../practices/sql) and [migrations](../practices/migrations): queries and schema changes.
- [REST API](../practices/rest-api), [proto](../practices/proto) and [JS client](../practices/js-client): the contracts and their client packages.
- [Containers](../practices/containers): the images a service publishes.
