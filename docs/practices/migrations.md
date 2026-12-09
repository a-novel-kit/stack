# Migrations

This page is about changing a service's database schema. A migration is the only way the schema changes: a pair of SQL files that a migrations job applies once, in order, while the previous release still serves. A migration merged to `master` is therefore permanent, and each one is a change to a live system. The conventions for the tables and queries themselves are in [SQL](./sql.md).

## How migrations run

A service keeps its migrations in `internal/models/migrations/`, embedded into its binary. Its `migrations` command hands them to golib's `postgres.RunMigrations`:

- It applies the pending migrations in timestamp order, and records each one once it succeeds. A failed migration runs again on the next run.
- PostgreSQL runs a file as one transaction, so a failure leaves nothing of it behind.
- Runners on one schema take turns, so two deploys never apply the same migration.
- The migrations job's connection sets `lock_timeout` to 3 seconds. A migration that waits longer for a lock gives up, so the queries queued behind it on its table proceed. The runner tries it again 2 seconds later, up to 5 runs in all.

In production, a release runs the migrations job before it rolls the servers, and Kubernetes ends the job after 40 minutes. The previous release keeps serving throughout, so every migration stays compatible with the code it replaces. Infra's [deployment runbook](https://github.com/a-novel/infra/blob/master/docs/runbooks/deployments.md#release-a-service) describes that sequence.

## Name the files

A migration is two files, an up and a down, sharing one name:

```text
YYYYMMDDHHMMSS_<description>.<up|down>.sql
```

```text
20261011184851_generation_live_owner_index.up.sql
20261011184851_generation_live_owner_index.down.sql
```

The timestamp is your local wall-clock time, to the second. Take it right before you create the files, and never reuse one:

```bash
date '+%Y%m%d%H%M%S'
```

Leave out `-u`. The existing migrations carry local time, so a UTC stamp can sort before one already merged. The description is specific and uses underscores.

## Merged migrations are immutable

A migration merged to `master` never changes, up or down, not even a comment. It already ran wherever the service is deployed, so an edit changes nothing there and the code drifts from the real schema. Fix a merged migration with a new one.

CI enforces this. The `check-migration-snapshots` job fails a pull request that changes an existing file among the migrations' `*.sql` or their schema snapshots, so only the files a pull request adds may change. A reviewed exception, such as a bulk snapshot regeneration, takes the `append-only-override` label. It is a privileged label: it counts only when a maintainer or an admin applies it, and a push removes it.

`service-template` deploys nothing, so it edits its initial migration in place, and its CI skips the check. Its [contributing guide](https://github.com/a-novel/service-template/blob/master/CONTRIBUTING.md) covers what a fork changes.

## Write the up and the down

The down reverses the up exactly, so a rollback restores the previous schema. It drops what the up created in reverse order:

- what was created last is dropped first;
- a pg_cron job is unscheduled before anything it calls is dropped;
- an index is dropped before the table it indexes;
- a view is dropped before the tables it reads.

A down that drops a table loses its data, which is expected: say so in a comment. An up that destroys data, such as a dropped column, gets the closest reversal. The down adds the column back, with a default where it was required, and its comment says what the restored rows hold.

A down guards each drop with `IF EXISTS`, so a partial rollback can run again. An up uses `IF NOT EXISTS` only where it is built to run twice, such as the leftover of a failed concurrent build. A table never takes it: a migration applied twice is a bug, and the error shows it.

`--bun:split` cuts a file into parts that run one after the other, each on its own. Split a file only where a statement refuses a transaction, such as a concurrent index build, or needs an earlier statement committed first. Statements without that need stay in one part, so a failure leaves nothing behind.

Comment the why: the SQL already says what it does. Document a column with a `/* */` comment on the line above it in `CREATE TABLE`:

```sql
-- Admission counts one owner's live generations to bound how many run at once. Partial, so the
-- count reads only pending and running rows, whatever the settled ones awaiting the purge add up to.
CREATE INDEX generations_live_owner_idx ON generations (owner_id)
WHERE
  status IN ('pending', 'running');
```

```sql
CREATE TABLE keys (
  id uuid PRIMARY KEY NOT NULL,
  /* Encrypted private key in JSON Web Key format, base64url-encoded. */
  private_key text NOT NULL CHECK (private_key <> ''),
  /* Public key in JSON Web Key format, base64url-encoded. Null for symmetric keys. */
  public_key text,
  -- …
);
```

## Test the migrations

Each service's `migrations_test.go` runs golib's `postgrestest.RunMigrationRoundtripTest`, which proves that every down reverses its up:

1. It applies each up alone and compares the schema with that migration's snapshot in `testdata/schema/`.
2. After a migration, it runs the fixture of the same name in `testdata/fixtures/`, if any. A fixture seeds the rows the next migration must carry.
3. It runs every down, checking the schema against the snapshot before it.
4. It applies the whole set again.

Each snapshot is bound to the migration history up to it, so a changed migration fails its snapshot. A new migration needs its new snapshot. `pnpm generate:go` records the snapshots against a running database, so start the service's database first:

```bash
SERVICE=service-genai

a-novel run service infra start "$SERVICE"
eval "$(a-novel run env "$SERVICE")"
pnpm generate:go
```

CI's `generated-go` job runs the same generation and fails when a snapshot differs from the committed one.

## Migrations on live tables

A migration runs while the previous release serves and long requests are in flight. A DDL statement waiting for its lock queues every later query on its table behind it. Keep any lock that blocks writes on a populated table under a second or two:

- **Build an index concurrently, alone in its file.** A file runs as one transaction, which `CREATE INDEX CONCURRENTLY` refuses. A concurrent build that gives up on a lock leaves an invalid index behind, and the runner runs the file again, so drop the leftover first, in its own part:

  ```sql
  DROP INDEX CONCURRENTLY IF EXISTS generations_sweep_idx;

  --bun:split
  CREATE INDEX CONCURRENTLY generations_sweep_idx ON generations (id)
  WHERE
    status IN ('pending', 'running');
  ```

  Its down is `DROP INDEX CONCURRENTLY IF EXISTS generations_sweep_idx;`.

- **Add a constraint `NOT VALID`, then validate it in a later file.** Adding a `CHECK` or a foreign key scans the table under a lock that blocks writes. `VALIDATE CONSTRAINT` scans under one that lets them through.
- **Add a column without rewriting the table.** A nullable column, or one with a constant default, changes only the catalog. A volatile default or a type change rewrites every row under an exclusive lock.
- **Backfill in batches, outside the migration.** One `UPDATE` over a table holds every row lock it takes until it commits.
- **Drop only what nothing reads, in any repository.** The release that stops naming a column or a table deploys everywhere before the release that drops it. The [versions](../process/versions.md) page describes that staged path. Infra reads columns too: each service's database metrics query them in `environments/production/cluster/queries/<database>.yaml`, and `<database>.sql` grants them to the metrics exporter after every migrations run. `<database>` is the service's name without `service-`, such as `genai`. A grant that names a dropped column fails the deploy, so remove the column from both first.

A table that stays small, such as one purged within hours, can take a plain statement. Judge by the size it reaches in production, not its size today.

## Scheduled jobs

A service schedules its database jobs with pg_cron, from one file: `internal/models/migrations/cron/jobs.sql`, embedded as `migrations.Jobs`. The migrations command runs it after the migrations, on every run. A database import keeps the migration history but leaves pg_cron's jobs out, since pg_cron's row-level security hides them from a dump by any role but a superuser. A job only a migration scheduled is gone after an import, so a job's schedule or command changes in the file, never in a new migration. The `cron/` directory keeps the file outside the append-only check.

A job's command calls a function that a migration defines. A release changes what the job does by replacing the function, the roundtrip snapshots record it, and a test calls it. Only a command that maintains pg_cron's own tables is written in the file itself. pg_cron records every run and deletes none, so a service with jobs also purges its rows of `cron.job_run_details`, scoped by its job-name prefix, as GenAI's `service-genai-purge-cron-runs` does.

The file runs only where pg_cron is installed. The databases `postgrestest.RunDBTest` clones have no `cron` schema, and PL/pgSQL resolves `cron.*` only when the guarded statement runs. Scheduling a name again replaces the role's own job of that name. A job another role owns, such as one a database host hands to the service's role, keeps its owner and takes the definition through `cron.alter_job`. Only a superuser sees that job and may call `alter_job`. PostgreSQL checks that privilege when it plans the statement, even when no row matches, so the call sits behind a check only a superuser passes:

```sql
DO $$
DECLARE
  definition record;
BEGIN
  IF NOT EXISTS (SELECT FROM pg_extension WHERE extname = 'pg_cron') THEN
    RETURN;
  END IF;

  FOR definition IN
    SELECT * FROM (
      VALUES
        (
          'service-genai-purge-settled',
          '10 seconds',
          format('SELECT %I.purge_settled_generations()', current_schema())
        )
    ) AS jobs (name, schedule, command)
  LOOP
    IF EXISTS (SELECT FROM cron.job WHERE jobname = definition.name AND username <> current_user) THEN
      PERFORM cron.alter_job(jobid, schedule => definition.schedule, command => definition.command)
      FROM cron.job
      WHERE jobname = definition.name AND username <> current_user;
    ELSE
      PERFORM cron.schedule(definition.name, definition.schedule, definition.command);
    END IF;
  END LOOP;
END
$$;
```

Name the loop record anything but `job`. In a query on `cron.job`, `job.schedule` is ambiguous with the table's own column.

Job names are global to the PostgreSQL instance, so a generic name collides with other services' jobs. Scope each name to its service: `service-genai-purge-settled`, never `purge`. The database image creates the extension in its init SQL, which runs before the first migration, as [Containers](./containers.md#the-database-image) describes.

Test the file with `postgrestest.RunTransactionalTest`, whose database has pg_cron and whose rollback leaves its jobs as they were. Cover a superuser and a database owner who is not one, since only the owner meets row-level security and the `alter_job` privilege.

To retire a job, delete it from the file and unschedule it in a migration, before any migration drops the function it calls:

```sql
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'service-genai-purge-settled';
  END IF;
END
$$;
```

## Review checklist

- Each up has its down, named with a local timestamp to the second.
- No merged migration changed. A fix is a new migration.
- The down drops in reverse creation order, each drop guarded with `IF EXISTS`.
- `--bun:split` separates only the statements that need it.
- The new snapshot is committed, and `pnpm generate:go` leaves no diff.
- On a populated table: indexes build concurrently, constraints arrive `NOT VALID`, no column add rewrites the table, and backfills run outside the migration.
- A dropped column or table is no longer read by any release still serving, nor by infra's metrics and grants.
- A pg_cron job lives in `cron/jobs.sql` under a service-scoped name, and every `cron.*` call sits behind the `pg_extension` check.
