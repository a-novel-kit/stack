# Run services

The daemon runs the services of every stack, the `app/service-*` repositories except templates. A platform runs on its own with `pnpm dev`, as its README shows.

A service runs as **targets**, the programs in its `cmd/` directory. A server stays up, and a job such as `migrations` runs once. Its **infrastructure** is what it depends on, such as its database. Name a target `<service>/<target>`:

```bash
SERVICE=service-json-keys
TARGET=rest
```

## Find what to run

```bash
a-novel run ps                              # every service and its state
a-novel run ps --service="$SERVICE"         # one service and its state
a-novel run topology --service="$SERVICE"   # what its targets depend on
```

## Start and stop a target

```bash
a-novel run start "$SERVICE/$TARGET"
```

Dependencies start first: the database, then migrations, then the target. Targets run from source. Run the container image instead with `--mode=container`:

```bash
a-novel run start "$SERVICE/$TARGET" --mode=container
```

A target runs in one mode at a time. Starting it in the other mode is refused; restart it with the new `--mode` instead.

```bash
a-novel run restart "$SERVICE/$TARGET"
a-novel run kill "$SERVICE/$TARGET"
```

Infrastructure outlives its targets, so restarts are quick. Start it alone:

```bash
a-novel run service infra start "$SERVICE"
```

Each start of the infrastructure runs the service's jobs again, such as its migrations, so every job must be safe to repeat. Stop the infrastructure once no target runs, or with `--force`:

```bash
a-novel run service infra kill "$SERVICE"
```

## Read the logs

```bash
a-novel run logs "$SERVICE/$TARGET" --follow     # live, until Ctrl+C
a-novel run logs "$SERVICE/$TARGET" --tail=100   # the last 100 lines
a-novel run logs "$SERVICE/$TARGET" --previous   # the run before this
```

Ctrl+C stops following, not the target. Infrastructure logs stream the same way, by the ID `run ps` shows.

## Reach a running service

Ports change on every run; ask the CLI:

```bash
eval "$(a-novel run env "$SERVICE")"
curl "$REST_URL/ping"
```

`run exec` runs a command with a target's environment, inside its container when it has one. A command on your machine reaches the database through `POSTGRES_DSN` or the discrete `POSTGRES_*` settings:

```bash
a-novel run exec "$SERVICE/migrations" -- sh -c 'psql "$POSTGRES_DSN"'
```

Both name `localhost`, the database's port on your machine and the service's login, with TLS off unless the target sets `POSTGRES_TLS_ENABLED`. They replace the compose file's values, which name the database inside the containers' network, for every process on your machine: a target running from source, `run exec` beside one, and `run env`. Services read the discrete settings, and `POSTGRES_DSN` serves a tool such as `psql`. A target in container mode keeps the compose values.

For a target running from source, get the debugger's attach command:

```bash
a-novel run debug "$SERVICE/$TARGET"
```

## Script it

`run watch` streams state changes as JSON, one object per line. `--service` and `--target` narrow it:

```bash
a-novel run watch --service="$SERVICE"
```

`run ps --format=json` and `run env --format=json` cover the rest. The [CLI reference](https://github.com/a-novel-kit/stack/blob/master/cli/README.md#machine-output) lists every machine format and exit code.

## When a command fails

**The daemon is not reachable.** Check it, then start it:

```bash
a-novel core status
a-novel core start
```

The daemon refuses to start without the default stack: run `a-novel core setup` to create it.

**A service or a target is not found.** The daemon reads each stack once, when it starts, and leaves out a service whose compose file breaks the [compose contract](https://github.com/a-novel-kit/stack/blob/master/cli/internal/daemon/discovery/doc.go). `a-novel core status` lists each stack's problems under its row, marked `!`. Fix what the problem names, then read the stacks again, keeping your targets up:

```bash
a-novel core restart --preserve-targets
```
