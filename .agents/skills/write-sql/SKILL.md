---
name: write-sql
description: >
  Write or review PostgreSQL queries, migrations, schema objects, and SQL embedded in Go. Load for
  any SQL work, including DAO files and internal/models/migrations.
---

# SQL Writing Skill

SQL appears in two contexts, DAO query files and schema migrations, each with its own lifecycle and
risk. The developer guide holds every convention; this skill routes you to it and adds the agent's
process.

## Read first

| When you                                                    | Read                                                                                                                                                                                                                                                                           |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Add or change a DAO query                                   | [Where a query lives](../../../docs/practices/sql.md#where-a-query-lives), [Parameters](../../../docs/practices/sql.md#parameters), [What a query returns](../../../docs/practices/sql.md#what-a-query-returns), [Bounded reads](../../../docs/practices/sql.md#bounded-reads) |
| Format any SQL file                                         | [Formatting](../../../docs/practices/sql.md#formatting)                                                                                                                                                                                                                        |
| Design a table, a column, a key or an index                 | [Column types](../../../docs/practices/sql.md#column-types), [Primary keys](../../../docs/practices/sql.md#primary-keys), [Integrity constraints](../../../docs/practices/sql.md#integrity-constraints), [Indexes](../../../docs/practices/sql.md#indexes)                     |
| Keep an ordered set, or write a batch operation             | [Ordered sets](../../../docs/practices/sql.md#ordered-sets), [Batch writes](../../../docs/practices/sql.md#batch-writes)                                                                                                                                                       |
| Delete auditable rows, add a view, or read the current time | [Soft deletes and views](../../../docs/practices/sql.md#soft-deletes-and-views), [Time](../../../docs/practices/sql.md#time)                                                                                                                                                   |
| Create a migration                                          | [Name the files](../../../docs/practices/migrations.md#name-the-files), [Write the up and the down](../../../docs/practices/migrations.md#write-the-up-and-the-down), [How migrations run](../../../docs/practices/migrations.md#how-migrations-run)                           |
| Fix or touch a merged migration or a snapshot               | [Merged migrations are immutable](../../../docs/practices/migrations.md#merged-migrations-are-immutable)                                                                                                                                                                       |
| Regenerate snapshots or test migrations                     | [Test the migrations](../../../docs/practices/migrations.md#test-the-migrations)                                                                                                                                                                                               |
| Change a populated table                                    | [Migrations on live tables](../../../docs/practices/migrations.md#migrations-on-live-tables), [How migrations run](../../../docs/practices/migrations.md#how-migrations-run)                                                                                                   |
| Schedule, change or retire a pg_cron job                    | [Scheduled jobs](../../../docs/practices/migrations.md#scheduled-jobs)                                                                                                                                                                                                         |
| Review SQL                                                  | [SQL checklist](../../../docs/practices/sql.md#review-checklist), [migrations checklist](../../../docs/practices/migrations.md#review-checklist)                                                                                                                               |
| Change `service-template`'s schema                          | `app/service-template/CONTRIBUTING.md`                                                                                                                                                                                                                                         |
| Read or write JSON Keys' keys                               | `app/service-json-keys/CONTRIBUTING.md`                                                                                                                                                                                                                                        |
| Change GenAI's purge or its jobs                            | `app/service-genai/CONTRIBUTING.md`                                                                                                                                                                                                                                            |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Before you write

Read the existing files in the same directory and follow their patterns. For a migration, also read
the most recent `.up.sql` and `.down.sql` to learn the current schema before you change it, and
check whether the file you mean to edit is already on `master`: a merged migration is fixed by a new
one.

Take a migration's timestamp from `date '+%Y%m%d%H%M%S'` immediately before you create its files.
Never guess, truncate or reuse one.

## After every edit

1. Run `pnpm format`. `pnpm format:go` never touches `.sql`, so skipping `pnpm format` leaves the
   file to fail the `lint-js` job.
2. Run `pnpm lint:go` when the change reaches Go files.
3. Load `write-go-tests` and verify or update the DAO test of the changed query: a SQL change often
   shifts results that the existing fixtures surface.
4. For a migration, regenerate the snapshots against a running database and confirm the roundtrip
   passes before you report the work done.

What each operation kind returns, and how the core reads it, belongs to `write-go-service`: load it
when a query change reaches the core.
