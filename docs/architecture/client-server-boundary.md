# Client and server

This page is about deciding what a server owns and what a client composes, whenever a feature spans both. A-Novel calls its rule **SSS/CEC: Simple Secure Server, Composable Ergonomic Client**. The server exposes a small set of secure primitives that hold every trust and invariant check. The client composes them into product workflows that can change with each redesign.

The name is A-Novel's shorthand, not an external standard. No single established pattern captures the whole rule, so it combines three foundations:

- **Protected mechanism apart from replaceable policy.** The Exokernel architecture is the close analogy: a small trusted boundary exposes primitives safely, and untrusted application code supplies the abstractions and policy on top. Security, legal and invariant-bearing policy still belongs to the server.
- **The end-to-end argument.** Application-specific behavior stays at the endpoint that holds the complete requirement, unless moving it lower is needed for correctness or measurably improves performance.
- **Resources and meaningful methods.** Stable server capabilities are resources with a small vocabulary of standard or domain methods. Resource-oriented API guidance allows a custom method when a transaction or a user intent does not fit the standard ones safely.

"Composable" is deliberate. Complexity never disappears when it moves. Accept product complexity at the replaceable client edge only when it makes the product easier to change, then contain it in typed client and domain modules with pleasant APIs, rather than scattering orchestration through visual components. The goal is the simplest whole system and the best user experience, not the fewest server lines.

## Who owns what

Assign authority before behavior. The **server** keeps:

- **Identity and access.** It derives identity from trusted authentication, and authorizes every access to every object independently.
- **Validation and limits.** It validates every untrusted request and enforces security, privacy, quota, billing, ownership and resource limits, including abuse spread across a composed workflow. Client validation is user experience only.
- **Authoritative facts and invariants.** It computes permissions, prices, entitlements, balances, policy choices and provider controls from trusted state.
- **A small set of meaningful operations.** Each write is atomic with respect to the invariant it owns, with idempotency, conditional writes or version tokens wherever retries and concurrency can repeat or race it. Every operation stays safe when a malicious client calls it in any order, with no assumed friendly prelude.
- **Secrets and evidence.** Secrets, privileged dependencies, private data and audit evidence stay behind the trust boundary.
- **Durable state and durable execution.** Long-running or paid work is an owner-scoped job, with bounded submission, status, cancellation, idempotency and usage, rather than a promise tied to one browser connection.

The **client** keeps, once those server duties hold:

- **The flow.** It interprets product definitions, walks flows, chooses order and context, composes independent operations, and decides which proposals or intermediate results to save.
- **Presentation.** It owns form shape, progressive disclosure, optimistic interaction, conflict UI, local drafts and recovery guidance.
- **Its own documents.** It validates and migrates documents whose shape changes often and belongs to the client, picks the schema each workflow needs, and adapts one stable set of server capabilities to several journeys.
- **Resumption.** It resumes orchestration from durable resource and job identifiers after a reload, a disconnect, or replacement by another client.
- **An ergonomic library.** When several features need the same composition, a typed client library provides the high-level API. The wire contract stays primitive, and the consuming API stays pleasant.

## A stable envelope around an evolvable payload

Never loosen data stability without saying what becomes flexible. The envelope stays stable: the stored bytes or their meaning, ownership, resource identity, version and concurrency tokens, timestamps, size and retention limits, and the entry and exit contracts.

Opaque or weakly constrained versioned JSON fits only when its meaning belongs to a replaceable client workflow, and when accepting an older or newer shape cannot break a server invariant. The server still validates its generic type, size, depth, retention and content safety. The client validates and migrates its schema.

A shape becomes a server-owned, public contract when any of these holds:

- Several independent clients must interpret it identically.
- It crosses a publication or integration boundary.
- Malformed content could affect authorization, money, privacy or another user's data.

A stable ownership envelope around evolvable content beats both extremes: a rigid server schema for every UI revision, and an unbounded arbitrary-JSON endpoint with no domain boundary.

## The placement test

Keep a behavior on the server when **any** answer is yes:

- Must several writes succeed or fail together to keep a business invariant?
- Does it decide access, money, quota, identity, privacy, provider policy or another authoritative fact?
- Must it continue safely after every client disconnects, or coordinate concurrent callers?
- Would exposing the data, secret or internal topology it needs cross a trust boundary?
- Must independent clients observe one shared interpretation at the same time?
- Would client composition create an unmeasured N+1, high-latency, heavy or failure-prone path?

Move a behavior to the client only when **every** answer is yes:

- Can it be composed from operations that each stay authorized, valid, invariant-safe, quota-bounded and atomic, under any order, replay and concurrency?
- Can every partial result be observed, resumed, retried, compensated or abandoned on purpose, without corrupting authoritative state?
- Is it product or interaction policy likely to vary by client or redesign?
- Can the client safely receive every input and choose every option it exposes?
- Can the supported clients and the shared typed library evolve on a compatible schedule, with explicit payload versions or capability discovery where they cannot?
- Is the budget for round trips, payload, concurrency, battery and failure acceptable, as measured?
- Can one correlation or operation identifier reconstruct the composed journey for support, audit and abuse detection?

When only network cost fails the test, add the narrowest bulk read, projection, batch submission or gateway aggregation that fixes the measured path, and leave the workflow on the client. When atomicity or trust fails, that unit stays on the server, even if the journey around it stays client-orchestrated.

### Escalation ladder

Stop at the first shape that passes the test:

1. Independent server primitives, composed by the client. A Go service already pairs every create, update, delete and content write with a bounded batch operation, as [Go services](/practices/go-services) describes, so many rows need no new batch.
2. A projection, a bulk read or a bounded batch, for a measured network problem.
3. One domain transaction or custom method, for an invariant that spans calls.
4. A durable server job or saga, for work that outlives the client or needs coordinated recovery.

## Plan the boundary

1. Map the user journey, and name every read, decision, side effect and durable result.
2. Mark, for each side effect, its source of trust, the owner of its invariant and its atomic commit boundary.
3. Design the smallest meaningful server capabilities, shaped neither after screens nor after raw table writes.
4. Compose at least two materially different client journeys from the same capabilities. A new server operation needs a new authoritative fact, invariant, protected capability or measured performance need.
5. Attack the design with a malicious, stale, duplicated, reordered, concurrent and disconnected client. Specify idempotency, conflict detection, partial completion, cancellation and recovery.
6. Count round trips and fan-out on the critical journeys. Measure total user-facing latency and total resource cost: lower server CPU alone is not a performance result.
7. State the supported clients and how they update, and trace one composed journey end to end. Version every client-owned payload, and define correlation and operation identifiers across calls.

## Record the cut

The planning issue records the boundary before the work splits by repository, as [designing a change](/process/design) describes. Add this section to its body:

```markdown
## Client/server boundary

| Concern   | Server mechanism / authority      | Client policy / composition | Failure & recovery                    |
| --------- | --------------------------------- | --------------------------- | ------------------------------------- |
| <concern> | <trusted primitive and invariant> | <ergonomic workflow>        | <retry, conflict, partial completion> |

- **Stable envelope:** <identity, ownership, versioning, limits, entry/exit contracts>.
- **Evolvable payload:** <client-owned shape and migration responsibility, or none>.
- **Composition proof:** <arbitrary order/replay/concurrency, partial failure, aggregate limits>.
- **Compatibility:** <supported clients, update cadence, capability/payload versioning>.
- **Total cost budget:** <latency, calls, payload/fan-out, client/server compute, measurement>.
- **Escalation:** <primitives | projection/batch | domain transaction | durable job/saga>.
- **Why this cut:** <how a redesign can change the client without weakening server guarantees>.
```

A specialist decision nobody can settle yet stays open in the issue's discussion.

## Shortcuts to reject

Each of these looks simpler and moves the risk somewhere nobody watches:

- Trusting client-side validation, identity, totals, policy or hidden fields.
- Assuming fewer server workflows means less security work. Every exposed sequence widens the adversarial state space, unless each primitive closes its own trust and invariant checks.
- Splitting one invariant into a sequence of client writes that can each fail.
- Adding an endpoint per screen, button or journey when stable primitives compose it.
- Calling raw table CRUD "simple". A primitive is domain-meaningful and invariant-safe.
- Freezing a client document whose shape changes often into server logic, only because the current UI knows its schema.
- Calling arbitrary JSON "flexible" when it can change access, money, public interoperability or another user's state.
- Treating opaque JSON as contract-free. Flexibility without bounded validation, explicit versions and an update model creates interoperability debt.
- Claiming client orchestration is faster without counting calls, payloads, retries, mobile latency and partial failures.
- Moving long-running execution into a browser's lifetime. Orchestration policy stays on the client, and each durable paid or privileged operation on the server.
- Reading "smart endpoints and dumb pipes" as this rule. In the microservices literature, the smart endpoint is usually the service, not the browser.

## Research basis

- [Engler, Kaashoek and O'Toole, Exokernel](https://pdos.csail.mit.edu/6.1810/2017/readings/engler95exokernel.pdf): separate resource protection from application-level management.
- [Saltzer, Reed and Clark, End-to-End Arguments in System Design](https://doi.org/10.1145/357401.357402): place application-specific functions at the endpoint that can implement them completely.
- [Fielding, REST](https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm): stateless interactions and a uniform resource interface for visibility, scalability and independent evolution.
- [Google AIP-121](https://google.aip.dev/121) and [AIP-136](https://google.aip.dev/136): prefer stable resources and standard methods, with a domain custom method when a transaction or user intent does not fit them.
- [Saltzer and Schroeder, The Protection of Information in Computer Systems](https://www.cs.virginia.edu/~evans/cs551/saltzer/): keep protection mechanisms economical, and mediate every access.
- [NIST SP 800-207](https://csrc.nist.gov/pubs/sp/800/207/final): grant no implicit trust to a caller, and authenticate and authorize each access to a protected resource.
- [OWASP input validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html) and [business-logic security](https://cheatsheetseries.owasp.org/cheatsheets/Business_Logic_Security_Cheat_Sheet.html): enforce trust and legal combinations on the server.
- [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html): idempotent semantics and conditional requests make retries and concurrent writes safe.
- [Google AIP-151](https://google.aip.dev/151), [AIP-180](https://google.aip.dev/180) and [AIP-231](https://google.aip.dev/231): give long work a durable operation, keep source, wire and semantic compatibility, and batch when consistent multi-resource reads need it.
- [AWS saga orchestration](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/saga-orchestration.html): durable coordination and compensating actions when a distributed transaction cannot be one atomic commit.
- [Azure chatty I/O](https://learn.microsoft.com/en-us/azure/architecture/antipatterns/chatty-io/) and [gateway aggregation](https://learn.microsoft.com/en-us/azure/architecture/patterns/gateway-aggregation): count network calls, and aggregate only a measured path.
- [RFC 9413](https://www.rfc-editor.org/rfc/rfc9413.html): flexibility is not free, and explicit extension and error-handling rules are safer than tolerating arbitrary input.
- [Model Context Protocol architecture](https://modelcontextprotocol.io/specification/2025-06-18/architecture/index): an independent example of simple capability servers orchestrated by a host. Its trusted host is no precedent for trusting a browser.
