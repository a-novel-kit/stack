# Compose

This page is about the compose files a service keeps in `builds/`, one per scenario: the local stack, each test suite's stack, CI and a platform's end-to-end run. The development file doubles as the manifest the `a-novel` daemon reads to run the service, so it follows a contract every service upholds. The images these files start are described in [Containers](./containers.md).

## The files

| File                                   | Scenario                                                            |
| -------------------------------------- | ------------------------------------------------------------------- |
| `podman-compose.yaml`                  | The local stack, which `a-novel run` drives                         |
| `podman-compose.go.internal.test.yaml` | The database the `internal/` tests reach directly                   |
| `podman-compose.go.pkg.test.yaml`      | A standalone gRPC stack for the Go client tests in `pkg/go`         |
| `podman-compose.pnpm.test.yaml`        | A standalone REST stack for the JavaScript client tests in `pkg/js` |
| `compose.ci.yaml`                      | The service's CI stack, which its `start-ci-services` action starts |
| `compose.e2e.yaml`                     | A platform's Playwright stack, from published images                |

A repository ships only the test envs its suites need.

## What every file shares

- **`context: ..`** points each build at the repository root, so a Dockerfile reaches any file with a path from the root.
- **A named network** joins the services. The development file uses `api`. A test env names its own after its scenario, such as `template-integration-rest-test`, so two scenarios running at once never share one.
- **No real secret.** A local credential is a constant or a `${VAR}` the CLI fills.
- **A dependency waits for health.** `depends_on` takes `condition: service_healthy`, so a standalone image that migrates at startup connects only once its database accepts connections:

  ```yaml
  service-template-rest:
    depends_on:
      postgres-template:
        condition: service_healthy
  ```

- **Podman needs the healthcheck in compose.** Podman builds OCI images by default, published images are OCI too, and Podman drops a Dockerfile's `HEALTHCHECK` from both. A service another waits on therefore repeats its image's check in a file Podman runs, or the stack waits forever. The same holds for a sibling service's published image that a target waits on.

  ```yaml
  x-postgres-healthcheck: &postgres-healthcheck
    test: ["CMD", "pg_isready"]
    interval: 1s
    timeout: 5s
    retries: 10
  ```

## The development compose contract

`podman-compose.yaml` runs the service locally, and the daemon reads its targets, infrastructure and volumes from it. Discovery in the CLI enforces these rules and logs each violation when the daemon starts:

- **Each `cmd/<target>` has a compose service** named `<service>-<target>`, behind `profiles: ["<target>"]`. The profile keeps targets out of a plain `podman compose up`: the daemon runs them itself, from source by default or as the profiled container on demand. It also keeps a container from binding the host port a target running from source holds.
- **A service without a profile is infrastructure,** such as a database or a mail server, always brought up and never run as a target.
- **A target with a healthcheck, in compose or in its Dockerfile, is a long-runner.** One without is a one-shot. One-shots run to completion each time the infrastructure comes up, so they must be idempotent.
- **A long-runner depends on its infrastructure only.** Its standalone image runs the service's one-shots at boot, so `podman compose --profile <target> up` alone brings it up, and the daemon gates it on every one-shot itself. podman-compose turns a dependency into Podman's `--requires`, which runs an exited one-shot again and fails when it ends before the check.
- **A target whose image cannot run its one-shot**, or a one-shot that needs another, depends on that one alone. The one-shot then lists, after its own profile, the profiles of what waits for it, since podman-compose fails on a dependency whose profile is off. The first profile alone names the target:

  ```yaml
  service-json-keys-migrations:
    profiles: ["migrations", "rotate-keys"]
  ```

- **A service describes only its own infrastructure.** Sibling services never appear in each other's files. A connection to a sibling reads a `<SIBLING>_<VAR>` reference the daemon fills.
- **Constants are written out, allocated values are references.** Credentials and test keys are inlined. Ports, hosts, URLs and DSNs appear as `${VAR}` references the daemon fills.
- **A target running from source reads only its `environment:` block.** Its image's `ENV` never reaches it. Repeat there every setting the standalone image sets with `ENV`, such as `SERVICE_ISSUER_OPTIONAL: true`, or the target starts only as a container.
- **The database keeps its data in a named volume**, so it survives a restart:

  ```yaml
  volumes:
    template-postgres-data:
  ```

The CLI only keeps the port values in step across services. Any file runs without it once those variables are set, as the template's [contributing guide](https://github.com/a-novel/service-template/blob/master/CONTRIBUTING.md) shows.

## Ports and connections

The development file and the test envs publish each host port as `${<NAME>_PORT}`, never a fixed number. The daemon allocates the ports of `podman-compose.yaml` when `a-novel run` starts the service, and `a-novel test` allocates those of each test env. Both derive the URLs and the database connection from them.

Write a target's own settings for the compose network: its database is `postgres-<service>` on port 5432, the container's port. The daemon owns `POSTGRES_PORT` for the host port it publishes the database on. A process on your machine, a target running from source or a test, gets the discrete `POSTGRES_*` settings the services read instead, on `localhost` with TLS off. The CLI also sets `POSTGRES_DSN`, which no service reads, for a command such as `psql`, as [Run services](../cli/services.md#reach-a-running-service) shows. A container keeps the values the file wrote.

## Postgres settings

Every database service sets these five variables. The last two make PostgreSQL require a password, with SCRAM. Never use `trust`, even locally: it accepts any connection without a password.

```yaml
environment:
  POSTGRES_PASSWORD: "${POSTGRES_PASSWORD}"
  POSTGRES_USER: "${POSTGRES_USER}"
  POSTGRES_DB: "${POSTGRES_DB}"
  POSTGRES_HOST_AUTH_METHOD: scram-sha-256
  POSTGRES_INITDB_ARGS: --auth=scram-sha-256
```

A test env's own database reads its credentials from variables, as above, and `a-novel test` fills them with local defaults. The service connecting to it reads the same three: `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DATABASE: "${POSTGRES_DB}"`. Never write that connection as a URL with its credentials, even with placeholders.

Every other database writes its local credentials out:

- in `podman-compose.yaml`, where the daemon fills only the ports and what derives from them;
- for a sibling service's database in a test env, since the three variables name one database;
- in `compose.ci.yaml` and `compose.e2e.yaml`, which run in CI without the CLI. `start-ci-services` passes `compose.ci.yaml` its database password.

## Test envs

`a-novel test` attaches each `podman-compose.<go|pnpm>[.<path>].test.yaml` file to the suite it names: `go.internal` to the Go tests under `internal/`, `pnpm` to the package's test scripts. A test env is a stack built for one run:

- It starts standalone images, so the stack is complete and self-contained.
- It mounts no volume, so every run starts from scratch.
- A client test env, `go.pkg` or `pnpm`, publishes no database port: its tests talk to the service, never to the database.
- It sets what the suite needs from the service, such as `REST_RATE_LIMITS_ENABLED: false` for a suite that sends many requests per route within a second.

## CI and end-to-end files

`compose.ci.yaml` describes the containers a service's CI jobs need: the database, and the standalone servers the client tests call. Its `start-ci-services` action starts the services a job names with Docker Compose, from the images the run built. Docker keeps a Dockerfile's `HEALTHCHECK`, so this file needs no healthcheck of its own.

`compose.e2e.yaml` lives in a platform. It starts the services the platform calls from their published images, pinned by digest, for its Playwright journeys. Podman may run it locally, so its services declare their healthchecks.

## Review checklist

- Builds use `context: ..`, and networks carry scenario names.
- Host ports are `${<NAME>_PORT}`, and a target's database port is 5432.
- Every `depends_on` waits on `service_healthy`, and the service it waits on declares its healthcheck in any file Podman runs.
- Targets sit behind their profile, and a long-runner depends on its infrastructure only.
- A target running from source finds every setting it needs in its `environment:` block.
- Databases use SCRAM with the five variables, and no file holds a credential URL or a real secret.
- Test envs mount no volume, and client envs publish no database port.
