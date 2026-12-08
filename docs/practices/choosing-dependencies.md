# Choosing dependencies

Every dependency is a trade between two pulls. Each third-party package is attack surface, a supply-chain risk, transitive weight, something that can break or go unmaintained, and a version to track, so fewer is better. Yet a library hands a whole problem's upkeep to its owner, while a home-made helper for a solved, non-trivial problem stays our bug surface and our maintenance forever. The decision below balances both on purpose.

## Import rarely, and broadly

The two pulls resolve into one rule: **import rarely, and when you do, pick the broad, trusted, well-maintained option and consolidate on it.** A batteries-included library from a reputable source that covers a whole domain beats a thin one you will supplement with three more later. The standard library comes first, and a pile of micro-dependencies is a smell.

The services' database layer shows the reasoning. They use [bun](https://bun.uptrace.dev/), which decodes structs, builds queries, runs migrations and carries hooks under one maintainer. A lower-level driver would need several more packages bolted on for the same ergonomics. One broad dependency replaces several narrow ones: fewer versions to track and one place to learn. Follow the reasoning, not the example: pick for the actual need, never by analogy.

## Walk the decision ladder

Name the required behavior, the supported versions and the boundary that owns the behavior first. Check whether the work can disappear altogether, as [Simplicity](/practices/simplicity) describes. Then walk these steps in order, and stop at the first answer that meets the same contract:

1. **Already solved in-house?** Use the standard library, a dependency already in `go.mod` or `package.json`, or `golib` and `nodelib`. A second library doing what an existing one already does is the most common avoidable dependency. Use an existing package through its documented API, within the project's ownership rules.
2. **Trivial and stable?** A few well-understood lines that are unlikely to change, such as a small string helper, a constant or a one-off transform, belong in the code. A dependency there costs supply-chain risk and a version for nothing. Whether a Go helper belongs in `golib` follows [golib's bar for additions](https://github.com/a-novel-kit/golib/blob/master/CONTRIBUTING.md#the-bar-for-additions).
3. **A solved, non-trivial domain?** Parsing, cryptography, SQL, HTTP routing, validation, serialization, UUIDs, time, retries and observability are where you buy instead of build: reimplementing them is how subtle bugs and security holes get in. Evaluate candidates, as the next section describes.
4. **Genuinely new to our domain?** When no good library exists, or every candidate fails the evaluation, build it. Design it so it could later move into a shared library, as [Go libraries](/practices/go-libraries) describes.

Keep the research proportional to the open question. Reusing a documented capability already installed needs no market survey. Adding or replacing a dependency always needs the evaluation below.

## Evaluate candidates

Compare each serious candidate against these criteria. The first three gate; the rest break ties.

| Criterion         | What to check                                                                                                                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Trust             | A reputable organization, a foundation or a healthy community beats a single unknown maintainer. Trust is what makes handing over the upkeep safe.                                             |
| Health            | Recent commits and releases, triaged issues, a real changelog, not archived. An abandoned library is an internal implementation you do not control.                                            |
| Security          | Known advisories, the size and trustworthiness of the transitive tree, and supply-chain hygiene such as signed releases and pinned CI. A small library that pulls in 40 packages is not small. |
| Coverage          | Whether it covers enough of the domain that no second library joins it. This is the consolidation lever, so weigh it heavily.                                                                  |
| License           | Compatible with the repository's license and distribution. An incompatible license blocks the candidate.                                                                                       |
| Footprint and fit | Binary or bundle size, an API that matches our patterns, and how cleanly it sits behind our own abstractions if we ever swap it.                                                               |
| Adoption          | Popularity corroborates trust and longevity. It is never a goal in itself.                                                                                                                     |

## Research from primary sources

Decide from current sources, never from memory:

- the library's official documentation and repository: README, changelog, release cadence, open issues;
- its registry page, [pkg.go.dev](https://pkg.go.dev) or [npmjs.com](https://www.npmjs.com), for versions, dependents and the transitive tree;
- security advisories: the [GitHub Advisory Database](https://github.com/advisories), the [Go vulnerability database](https://pkg.go.dev/vuln/), npm audit data;
- reputable comparisons and community experience, weighted below the primary sources and checked against the repository itself.

Prefer recent, primary information over old blog posts.

## Policies that apply

A dependency, once chosen, follows the workspace's rules:

- **Locked versions, no `replace`.** Every consumer builds with an exact released version: `go.mod` records it, and `pnpm-lock.yaml` resolves a `package.json` range to it. Renovate bumps both. A dependency on another A-Novel repository follows [Versions](/process/versions).
- **Tools in their own modules.** A Go generator, linter or test tool lives in its own `<tool>.mod` and `.sum` files, never in the main `go.mod`, and is never installed globally. [Go](/practices/go) describes the layout.
- **Actions pinned to a commit.** An action from outside `a-novel-kit/workflows` is pinned to its release commit, as [Workflows](/practices/workflows) describes.
- **A stricter bar in the kit.** A shared library takes on any dependency more reluctantly than a service, since every consumer inherits it. [Go libraries](/practices/go-libraries) covers that bar.
- **A reviewer acknowledges every manifest change.** The required `check-dependencies` check fails a pull request that changes `go.mod`, a tool's `.mod`, `go.work`, `package.json` or `pnpm-workspace.yaml`, until a reviewer adds the `allow-dependency-change` label. The label records the reviewer's acknowledgement, so the author never adds it, and a new push removes it.

## Record the decision

Write a short, justified recommendation into the **Proposed approach** of the planning issue, as [Design a change](/process/design#record-the-decision) describes. It names the need, the options weighed (the standard library, an existing package, a named library, our own code), the evidence with its sources, and the call with its reasoning. To build, say why every option to buy fell short. To buy, say why this library and not a narrower one. Recording the sources lets a reviewer check the call.

Two short cases show the shape:

- **Build.** A 15-line helper formats an internal ID into a display string, specific to our domain. No library fits without contortions, and the logic is trivial and stable. Write it in the code: a dependency would add supply-chain risk for nothing.
- **Reuse.** A new service needs structured logging, and `golib` already exposes the organization's logging setup. Use it: another logging library would fragment the codebase and duplicate a solved concern.
