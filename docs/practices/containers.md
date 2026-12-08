# Containers

This page is about the container images a service builds from its `builds/` directory. Production runs one small image per process: each server, each job and the database. Local stacks and tests add standalone images that run a whole service from one container. Every service shares the same recipes, so an image reads the same in any repository. How local stacks wire the images together is in [Compose](./compose.md).

## Image kinds

| Kind       | Files                                                                       | Runs                                                                 |
| ---------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Server     | `grpc.Dockerfile`, `rest.Dockerfile`, `sweep.Dockerfile`                    | A long-running server, against a database already migrated           |
| Job        | `migrations.Dockerfile`, `rotate-keys.Dockerfile`, `maintenance.Dockerfile` | One task, to completion                                              |
| Standalone | `standalone.grpc.Dockerfile`, `standalone.rest.Dockerfile`                  | The service's jobs, then its server, for local stacks and tests only |
| Database   | `database.Dockerfile`                                                       | PostgreSQL with pgBackRest and the service's extensions              |

Each production image carries only its own binary, so a server holds no migration code and a job no server code. The database image holds no migration: the migrations job applies them. A standalone image runs its jobs at every start, which is unsafe where several replicas start at once, so production never runs one.

## Build an image locally

Build one image from the repository root after each change to its Dockerfile:

```bash
NAME=grpc

podman build --format docker -f "./builds/$NAME.Dockerfile" \
  -t "$NAME:local" .
```

`a-novel build -t podman` builds every image of the repository, as [Test and build](../cli/test-build.md) describes. A build that reuses its cache can show a step that failed before as passing, so rebuild before you trust it.

## Go images

Every Go image builds in two stages: a builder that compiles the binary, and an Alpine runtime that receives it.

```dockerfile
FROM docker.io/library/golang:1.27.4-alpine AS builder

# CGO_ENABLED=0 produces a fully static binary, required to run safely on Alpine's musl libc.
ENV CGO_ENABLED=0

WORKDIR /app

# Download dependencies before the source copy, so the module layer survives source-only rebuilds.
COPY go.mod go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod \
    go mod download

# grpcurl backs the healthcheck; installing it before the source copy keeps its layer cached too.
RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    GOBIN=/usr/local/bin go install github.com/fullstorydev/grpcurl/cmd/grpcurl@v1.9.3

# The whole source trees: .dockerignore drops tests and docs, and the build cache mount
# recompiles only the packages that changed.
COPY ./cmd ./cmd
COPY ./internal ./internal

# -ldflags="-s -w" strips the symbol table and DWARF debug info, shrinking the binary.
# -trimpath removes local filesystem paths for reproducible builds.
RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    go build -ldflags="-s -w" -trimpath -o /grpc ./cmd/grpc/

FROM docker.io/library/alpine:3.25.0

COPY --from=builder /grpc /grpc
COPY --from=builder /usr/local/bin/grpcurl /usr/local/bin/grpcurl

HEALTHCHECK --interval=1s --timeout=5s --retries=10 --start-period=1s \
  CMD ["grpcurl", "--plaintext", "-d", "", "localhost:8080", "grpc.health.v1.Health/Check"]

ENV GRPC_PORT=8080

EXPOSE 8080
# TLS port.
EXPOSE 443

CMD ["/grpc"]
```

The builder keeps this order, so a change to the source leaves the module download and the tools cached:

1. `COPY go.mod go.sum ./`
2. `RUN go mod download`
3. `RUN go install` of each tool the runtime image ships, pinned to a version, never `@latest`
4. `COPY` of the source directories
5. `RUN go build`

- **Every `RUN` mounts the module cache**, and the steps that compile also mount the build cache.
- **Every `go build` is static, stripped and path-free:** `CGO_ENABLED=0`, set once as `ENV`, then `-ldflags="-s -w"` and `-trimpath`. A binary linked against glibc fails with "not found" on Alpine's musl. Build a package path, `./cmd/grpc/`, never a file.
- **Copy whole source directories.** `.dockerignore` drops the tests and fixtures, and the build cache recompiles only what changed, so a new internal package or embedded file needs no Dockerfile change. Add `COPY ./pkg/go ./pkg/go` only for a binary that imports it, and remove `pkg/` from [`.dockerignore`](#dockerignore), as Authentication does.
- **A standalone image chains its builds** in one `RUN`, each `go build` joined with `&&`, and starts with `CMD ["sh", "-c", "/migrations && /rest"]`.

The runtime stage holds the binaries and what they need at run time: no package manager and no build output. Alpine gives the standalone images the shell they start with, and every image BusyBox's tools, at a small size.

## Healthchecks

Every image that serves traffic has a `HEALTHCHECK`, written in exec form. hadolint refuses the shell form (DL3025), and each probe exits non-zero on failure by itself.

| Image       | Probe                                                                         |
| ----------- | ----------------------------------------------------------------------------- |
| gRPC server | `grpcurl` on `grpc.health.v1.Health/Check`, installed in the builder          |
| REST server | BusyBox `wget` on the versioned ping, such as `http://localhost:8080/v0/ping` |
| Database    | `pg_isready`, with the configured role and database                           |
| Job         | none: a job runs to completion                                                |

```dockerfile
HEALTHCHECK --interval=1s --timeout=5s --retries=10 --start-period=1s \
  CMD ["wget", "-qO", "/dev/null", "http://localhost:8080/v0/ping"]
```

Alpine's BusyBox already ships `wget`, so no image adds `curl` for a probe.

The database probe names the role and the database through `sh -c`. `pg_isready` otherwise connects as the system user, and a role or database that does not exist makes the server log a failed connection on every probe. libpq reads an empty `PGUSER` or `PGDATABASE` as unset, so the probe still works where those variables are missing:

```dockerfile
HEALTHCHECK --interval=1s --timeout=5s --retries=10 --start-period=1s \
  CMD ["sh", "-c", "PGUSER=$POSTGRES_USER PGDATABASE=$POSTGRES_DB pg_isready"]
```

Kubernetes ignores `HEALTHCHECK`, which serves the local stacks and CI. In production, infra's smoke and health checks run its `modules/smoke-check/smoke.sh` inside the service's own image, with the same `grpcurl` or BusyBox `wget`. A runtime image therefore keeps that tool and a POSIX `sh`.

## The database image

Every service with a database ships the same recipe: signed Wolfi packages assembled by apko, plus pgBackRest built from its checksum-verified upstream release. Each service keeps its own copy. Start from `service-template`'s `builds/database.Dockerfile`, `database.apko.yaml` and `database.builder.apko.yaml`, then add the service's packages and its init SQL, `builds/database.sql`. A copy differs from the template's in two ways only: the versions, which Renovate and the lock refresh move, and what the service needs, such as GenAI's pg_cron. Any other difference is drift to fix.

Production runs the image under CloudNativePG, whose instance manager replaces the entrypoint and whose Barman Cloud plugin takes the backups. Infra relies on UID and GID 999, the PostgreSQL binaries on the `PATH`, and the extension packages. The local stacks and tests rely on the rest: `PGDATA=/var/lib/postgresql/18/docker`, the upstream `docker-entrypoint.sh`, the init SQL, `bash` and `pg_isready`. Keep the entrypoint, the extensions, the authentication and the archive settings unless your change is about them.

- **A lock pins every package.** Beside each apko manifest, `database.apko.lock.json` pins every package the manifest resolves to. The manifest names packages without versions, and the build fails when it resolves to a package its lock lacks. The weekly `apko locks` workflow re-resolves the locks and opens one pull request.
- **Extensions come from Wolfi packages.** Find the exact release in Wolfi's `APKINDEX` before you pin it. Only pgBackRest is built from source, in a stage the image discards, so compilers never reach the runtime. A cleanup `RUN` removes files from later layers only, never from earlier ones.
- **Release downloads retry.** The packages stage fetches apko and pgBackRest with `curl -fsSL --retry 5 --retry-all-errors`, since GitHub's release downloads answer 5xx now and then and BusyBox `wget` never retries. The pinned checksums still decide what the image uses.
- **The image rebuilds to the same digest.** Infra tells a real database change from a version bump by digest alone, and the `test-reproducible-database` CI job checks it.
- **Server settings an extension needs at init go in `postgresql.conf.sample`**, under `/usr/share/postgresql18/`, which initdb copies. The server that runs the init SQL then has them too.
- **The init SQL creates the extensions**, before the first migration runs.

GenAI's pg_cron shows the full pattern. It loads as a preloaded library, and its jobs run as background workers, `cron.use_background_workers = on`: a job that opened its own connection logs in over TCP without a password, which SCRAM authentication refuses. An entrypoint wrapper sets `cron.database_name` from `POSTGRES_DB`, for the `postgres` command only. CloudNativePG skips the entrypoint, so infra's cluster root sets both settings on the database. A new extension's server settings join them there.

Test the image through its normal entrypoint, with its init scripts, authentication and a persistent volume, not only an overridden command. A green build or restore test does not prove the image free of advisories.

A data directory is not portable between the earlier Debian image and the Wolfi one. Moving between them takes a fresh volume, or a logical dump and restore.

A new PostgreSQL major renames the packages, such as `postgresql-18*` and `pg_cron-18`, and the paths that carry the major: `PGDATA`, `/usr/libexec/postgresql18`, `/usr/share/postgresql18/` and the `/usr/lib/postgresql/18` links. Wolfi publishes each extension for a new major on its own schedule, so check every one in `APKINDEX` first. The release is breaking, and infra raises the database's major on its pin during a planned downtime, as infra's [major upgrade runbook](https://github.com/a-novel/infra/blob/master/docs/runbooks/database.md#postgresql-major-upgrades) describes.

## Dockerfile rules

- **Copy an executable with its mode:** `COPY --chmod=755 <src> <dst>`, one instruction instead of a `COPY` and a `RUN chmod +x`.

  ```dockerfile
  COPY --chmod=755 ./builds/database.entrypoint.sh /usr/local/bin/database.entrypoint.sh
  ```

- **Name the user by its numeric IDs.** hadolint refuses a `USER` by name (DL3066), since a runtime cannot tell whether a name is root. `USER 1000:1000` is the `node` user of the Node.js images.
- **Pin every tool you install**, by version and, for a download, by checksum.
- **Give a setting that holds no secret a name that does not read as one.** Two linters guess a secret from an `ARG` or `ENV` name, in any case:

  - BuildKit's `SecretsUsedInArgOrEnv` flags a whole `_`-separated segment `apikey`, `auth`, `credential`, `credentials`, `key`, `password`, `pword`, `passwd`, `psw`, `secret` or `token`, unless another segment is `public`, `file` or `version`.
  - hadolint's DL3064 flags `api_key`, `client_key`, `password`, `private_key`, `privatekey`, `secret`, `token` or `username` anywhere in the name, and listed names such as `AWS_ACCESS_KEY_ID`, unless the name ends in `_FILE`.

  Rename the setting rather than silence either check: a silenced check also hides a real secret added later. `SERVICE_TOKEN_ISSUER_OPTIONAL` failed both and `SERVICE_TOKENS_OPTIONAL` still failed DL3064, so the standalone images set `SERVICE_ISSUER_OPTIONAL`.

## .dockerignore

A `.dockerignore` at the repository root keeps the build context small: everything in it is sent to the builder on every build. The template's excludes:

| Path                                      | Why                                                   |
| ----------------------------------------- | ----------------------------------------------------- |
| `.git`, `.github`, `.claude`              | Never needed in a build, and large                    |
| `node_modules`                            | Large, and no Go build reads it                       |
| `**/*_test.go`, `**/testdata`, `**/mocks` | Tests, fixtures and mocks stay out of images          |
| `pkg/`                                    | The client packages, unless a binary imports `pkg/go` |
| `*.md`, `**/*.ts`, `**/*.js`, `coverage/` | Docs and frontend files                               |

Add a new large top-level directory, such as downloaded tools or generated output, when you create it.

## Checks

The `lint-dockerfile` CI job runs hadolint over every Dockerfile, and hadolint runs shellcheck over each `RUN` block. Each image's build job then builds it and runs it once: a server or the database until it reports healthy, a job until it exits 0. The standalone images skip that run, since the client test jobs boot them.

## Review checklist

- The builder keeps its layer order, mounts its caches, and builds static, stripped binaries.
- Each installed tool is pinned, and the runtime adds no package manager or `curl`.
- Every server and the database have an exec-form `HEALTHCHECK`, and jobs have none.
- A database copy matches the template's recipe but for versions and the service's needs, and its locks match its manifests.
- Executables arrive with `COPY --chmod`, and `USER` is numeric.
- No setting is named like a secret, and no check is silenced.
- `.dockerignore` covers every large directory.
