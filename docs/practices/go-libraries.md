# Go libraries

The kit libraries, `golib` and `jwt`, are Go modules that every service pins at a released version. Each export is maintained for as long as one consumer uses it, so the bar for an addition is higher than in a service, and a change to an export is a change to every consumer. [Architecture](../architecture/index.md) defines a library and when one graduates. Everything on [Go](./go.md) applies here too.

## What goes in golib

`golib` stays small: its ideal end state is to disappear, with every service depending on external libraries only. It holds generic glue that services would otherwise copy, never business logic, never a wrapper around a library that already does the job, and never a copy of the standard library. golib's [contributing guide](https://github.com/a-novel-kit/golib/blob/master/CONTRIBUTING.md) sets the bar for an addition and the layout of its packages. Ask a maintainer when you cannot tell whether code is generic or about the domain.

## Dependencies in a library

A library consolidates dependencies, so the services have fewer to vet. A new dependency in a library works against that goal, and every consumer inherits it, so the bar is higher than [in a service](./choosing-dependencies.md):

- **Add one only to avoid hand-rolling something substantial** that the dependency does well and broadly.
- **Pick a dependency an organization backs**, never one tied to a single personal account. An organization survives a maintainer losing interest, and a public library cannot afford a dependency abandoned overnight. It must also be well maintained, with broad coverage and an active issue tracker.
- **Propose it with the alternatives spelled out.** A maintainer approves each new module, and in a library the answer leans to no.

## Documentation

A library's doc comments are its documentation, since every consumer reads them on pkg.go.dev and in an editor. Give every exported symbol one, as [code comments](./code-comments.md) describes. `Example` functions show the public API in use and run as tests, as [Go tests](./go-testing.md#library-tests) describes.

A release that asks anything of its consumers ships a migration guide in `docs/migrations/`, as [Releases](../process/releases.md) describes.

## Change or remove an export

Services pin a released version, so every exported identifier, signature, error value and default is a contract. Before you change one, find every consumer in both organizations, as [Versions](../process/versions.md) describes. None of these changes needs a major:

- **An export no repository uses** goes in one minor release, with a migration guide. Dead code needs no deprecation.
- **An export in use** changes in stages. Its replacement lands beside it in a minor release, and the old form's doc comment says "Prefer X". Consumers move, then a later minor removes the old form. Never add a `// Deprecated:` paragraph to an export in use: staticcheck's SA1019 would fail each consumer's lint on the bump that brings it.
- **A retired positional parameter** becomes variadic when it is the last one. Otherwise the replacement takes a new name.

`httpf.NewMux` and `grpcf.NewGRPCServer` show the last rule. They replaced `httpf.NewRouter` and `grpcf.NewServer`, whose ignored tracing argument sat before others, and golib v0.67.0 removed the old forms once no repository used them. A helper that a newer upstream release subsumes leaves the same way.

## Graduate a package

A golib package that grows a broad, cohesive API with value beyond A-Novel's own needs graduates to an `a-novel-kit` repository of its own. `jwt` did, since no suitable Go JWT library existed. Maintainers decide: open an issue that names the candidate rather than moving it. Once graduated, the package is a public library that strangers build on:

- **Design the API for the domain**, not for A-Novel's needs. `jwt` implements JWA, JWE, JWK, JWS and the claims layer, not only the token flows Authentication uses.
- **Write a README that is its user guide**, with the Go version, CI and coverage badges and the `go get` line. `docs/migrations/` holds its migration guides.
- **Gate its coverage** with a `codecov.yml`, keep coverage high, and give each major entry point an `Example`.
- **Take the organization defaults**: GitHub shows the `SECURITY.md` and code of conduct of `a-novel-kit/.github`, so the repository adds only its `LICENSE` and a `CONTRIBUTING.md` that links the organization's guide and only adds to it.

## Repository setup

Match the setup the repository already has. A kit library keeps the standard shape:

- **pnpm scripts** wrap the tools, named as [package scripts](./package-scripts.md) describes, with each Go tool pinned in its own modfile. No repository keeps a Makefile.
- **Protobuf**, where a library ships some, as `golib`'s `grpcf` does, generates with `buf` and follows the [Protobuf](./proto.md) contract rules strictly.
- **`renovate.json`** keeps the dependencies current, and a pnpm workspace with `prettier.config.js` formats the Markdown.
- **CI** runs the reusable workflows of `a-novel-kit/workflows`, which [CI checks](../process/ci.md) maps.
- **Releases** run the repository's `release` workflow, and the Go proxy serves the tag, as [Releases](../process/releases.md) describes.

A library change that a service needs crosses repositories. The library merges and releases first, and the service then takes the release through Renovate, as [Versions](../process/versions.md) describes.
