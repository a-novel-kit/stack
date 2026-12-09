# Test and build

`a-novel test` and `a-novel build` cover the directory you run them in: one repository, or the whole workspace from the stack root. Pick what to run; failures print in full at the end.

## Test

```bash
a-novel test
```

Tests that need a database get a throwaway one. `-y` skips the picker, `--type` keeps one kind of target, and `--help` lists the other filters:

```bash
a-novel test -y --type=go     # Go tests only; pnpm keeps the pnpm ones
```

For a single package, plain `go test` is quicker.

## Build

```bash
a-novel build
```

`a-novel build` builds the Go binaries, pnpm bundles and container images it finds.

## Parallelism

With the picker, several targets run at once. With `-y`, one runs at a time. `-j` sets the limit:

```bash
a-novel test -y -j 4
```

Each checkout gets its own test databases, so runs in two repositories or two worktrees never meet. A second run in the same checkout stops while the first still uses them.

A run untags the images its test databases built once it ends, so a removed checkout leaves no tag behind. The untagged images stay as build cache for the next run. An image `a-novel build` tagged keeps its name; remove it by that exact name, never with a store-wide prune, as [parallel stacks](./stacks#what-not-to-clean-up-by-hand) explain:

```bash
IMAGE=ghcr.io/a-novel/service-json-keys/rest:local
podman rmi "$IMAGE"
```

## Lint, format and generate

Most repositories expose these as pnpm scripts, [named the same everywhere](/practices/package-scripts). A repository's `CONTRIBUTING.md` names any check outside them.

```bash
pnpm lint            # every linter of the repository
pnpm format          # rewrite files to the formatting rules
pnpm generate:go     # Go repositories: regenerate mocks and protobuf code
```

In a service, `pnpm generate:go` also records the migration snapshots against the service's database. Start the database first, as [Test the migrations](/practices/migrations#test-the-migrations) shows.

`pnpm run` lists the rest. When Go lint fails on your machine and passes in CI, or the reverse, the [Go practices](/practices/go) explain the cache to clear.

## Before you push

From the repository you changed, run the checks its CI runs. Lint checks formatting, so format first:

```bash
pnpm format
a-novel test -y
pnpm lint
a-novel build -y -t podman   # when the change touches an image
```

CI runs every Go test with the race detector, and `a-novel test` runs without it, so a data race can pass on your machine and fail CI. Before you push a change to concurrent code, to a DAO, or to tests that share values across parallel cases, run the race detector yourself:

```bash
GOFLAGS=-race a-novel test --type=go -y
```

Each test inherits your environment, so `go test` takes the flag, and a test that needs a database still gets one.

## What CI runs

CI runs the same checks through the shared workflow actions, not through the `a-novel` CLI: `gotestsum` for Go tests, `golangci-lint` and `buf` directly, and the repository's Node.js lint script. [CI checks](/process/ci) maps each job.

## Deep dive: how tests get a database

A Go module that ships `builds/podman-compose.go.test.yaml` runs its tests beside the services that file declares, such as Postgres. A file named `podman-compose.go.<path>.test.yaml` scopes its environment to the packages under `<path>`, as `go test ./<path>/...`, and the packages no file covers run in a target of their own, without one. A pnpm `test` or `test:<name>` script takes `podman-compose.pnpm.test.yaml` or `podman-compose.pnpm.<name>.test.yaml` the same way. A module without such a file runs one plain `go test ./...`.

Each target brings its environment up around the run: ports allocated, health awaited, everything torn down after. Independent environments run side by side. A test process reaches its database through the same `POSTGRES_*` settings and `POSTGRES_DSN` a [running service](./services#reach-a-running-service) gets, with the login the compose file hands the database.

A run that ended badly can leave an environment up. The next run in that checkout finds it: the picker asks whether to clean it or abort, and with `-y` or without a terminal, the run cleans it and goes on. Only that checkout's leftovers are touched. `--keep` leaves the environment up on purpose, and the next run reuses its containers and data.
