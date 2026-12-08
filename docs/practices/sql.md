# SQL

This page is about the SQL a service runs against its PostgreSQL database: the queries of its DAO layer and the schema conventions every table follows. Each query sits in a file of its own, so it reads, formats and reviews as SQL. The database enforces what keeps rows consistent with one another, and every query bounds what it reads. Changing the schema itself is the subject of [Migrations](./migrations.md).

## Where a query lives

Each DAO operation has one `.sql` file, named after the Go file that runs it, in `internal/dao/`. One file holds one query.

| Go file                 | SQL file                 |
| ----------------------- | ------------------------ |
| `pg.itemList.go`        | `pg.itemList.sql`        |
| `pg.jwkSearch.go`       | `pg.jwkSearch.sql`       |
| `pg.credentialsList.go` | `pg.credentialsList.sql` |

The Go file embeds the query in an unexported variable at package level:

```go
//go:embed pg.itemList.sql
var itemListQuery string
```

Keep DAO SQL out of Go string literals, and never build it with `fmt.Sprintf`. A query assembled from strings opens a path for injection and escapes the formatter. Short maintenance SQL without parameters, run once from a `cmd/` entry point, may stay an inline string.

## Parameters

A query takes bun's positional parameters, `?0`, `?1`, `?2`, counted from zero. They map to the arguments after the query in `db.NewRaw`:

```sql
SELECT
  *,
  count(*) OVER () AS total
FROM
  items
ORDER BY
  id DESC
LIMIT
  ?0
OFFSET
  ?1;
```

```go
err = db.NewRaw(itemListQuery, request.Limit, request.Offset).
	Scan(ctx, &entities)
```

bun substitutes `?N` only. PostgreSQL's own `$1` reaches the server untouched and fails.

## Formatting

`pnpm format` formats SQL through Prettier's SQL plugin, set to PostgreSQL. `pnpm format:go` leaves `.sql` files alone, and the `lint-js` CI job fails on an unformatted one, so run `pnpm format` after every SQL change.

Prettier lays the query out: each clause on its own line, its body indented two spaces, one list item per line. It keeps the case you write, so the rest is yours:

- Write keywords in capitals: `SELECT`, `WHERE`, `ORDER BY`, `RETURNING`, `NULL`.
- End every statement with `;`.
- Explain with `--` comments. Document a column with a `/* */` comment on the line above it in `CREATE TABLE`.

## Column types

| Value                | Type                              |
| -------------------- | --------------------------------- |
| Entity identifier    | `uuid`                            |
| Text, short or long  | `text`                            |
| Boolean              | `boolean`                         |
| Integer              | `smallint`, `integer`, `bigint`   |
| Exact decimal, money | `numeric(p, s)`                   |
| Instant              | `timestamp with time zone`        |
| JSON payload         | `jsonb`                           |
| Array                | the element type followed by `[]` |

`varchar(n)` gains nothing over `text` in PostgreSQL. A length limit belongs to the service's validation, unless storage itself must cap it, as a `CHECK` on `octet_length`. A `float` loses exact amounts, so money takes `numeric`.

Every timestamp carries its time zone: a bare `timestamp` shifts with the server's zone and daylight saving. A new column keeps full precision, which tells apart two updates in the same second. The older tables of JSON Keys and Authentication store whole seconds, as `timestamp(0) with time zone`.

A required text column refuses the empty string, since Go's zero value makes an empty string easy to store by mistake:

```sql
name text NOT NULL CHECK (name <> ''),
```

## Primary keys

Every entity's primary key is a `uuid`. The service generates it with `uuid.NewV7` before the insert, so the caller holds the ID without a round trip, and the column defaults to `uuidv7()`. A UUIDv7 starts with its creation time. Inserts then land at the end of the index, and the key orders rows by age, as the template's item list does.

A UUIDv7 reveals when its row was created. Generate an ID whose creation time must stay private with `uuid.New`.

`serial` and `bigserial` keys leak row counts and leave the client unable to generate an ID, so no table uses them.

## Integrity constraints

The schema keeps rows consistent with one another. The rules of a request, such as who may change a row, stay with the service's validation and ownership checks.

A row that references siblings under one parent stores the parent's ID and reaches each sibling through a composite foreign key. Each referenced table holds a `UNIQUE (parent_id, id)` key for it:

```sql
CREATE TABLE labels (
  id uuid PRIMARY KEY NOT NULL DEFAULT uuidv7(),
  project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  -- …
  CONSTRAINT labels_project_id_id_key UNIQUE (project_id, id)
);

-- tasks holds the same key, tasks_project_id_id_key.
CREATE TABLE task_labels (
  project_id uuid NOT NULL,
  task_id uuid NOT NULL,
  label_id uuid NOT NULL,
  -- …
  PRIMARY KEY (task_id, label_id),
  -- Both keys carry the project, so a task's label exists and shares its project.
  CONSTRAINT task_labels_task_fkey FOREIGN KEY (project_id, task_id) REFERENCES tasks (project_id, id) ON DELETE CASCADE,
  CONSTRAINT task_labels_label_fkey FOREIGN KEY (project_id, label_id) REFERENCES labels (project_id, id) ON DELETE CASCADE
);
```

A write to `task_labels` then proves its task and its label exist in its project, with no read before it. A list of a project's task labels filters on `project_id` alone.

golib's `postgres.SQLState` returns the SQLSTATE code and the name of the constraint a write broke. A DAO that turns a violation into a sentinel error matches that name, so give each such constraint an explicit name.

A value derived from other rows, such as a project's stored bytes, is kept by statement-level `AFTER` triggers that read their transition tables (`REFERENCING NEW TABLE AS new_rows`, `FOR EACH STATEMENT`), one trigger per table and event. No DAO statement maintains it, and the migration that creates the triggers documents them.

## Indexes

- Index the columns the frequent queries filter on.
- Index every foreign key column. PostgreSQL indexes the referenced key, never the referencing column.
- Index the sort column of a large table's ordered reads.
- Make an index partial when its queries always share a condition. GenAI counts an owner's live generations from one:

  ```sql
  CREATE INDEX generations_live_owner_idx ON generations (owner_id)
  WHERE
    status IN ('pending', 'running');
  ```

  A partial index's predicate must be immutable, so it cannot compare with the current time.

- Prefer a unique index to a `UNIQUE` column constraint when it arrives after the table, or when it must be partial, such as one active row per key (`WHERE deleted_at IS NULL`).

Give the planner a bound it can see. A value a subquery computes, such as `(SELECT uuidv7(interval '-27 hours'))`, is known only at run time, so the planner assumes it matches a third of the rows and may scan the whole table. A stable expression such as `CURRENT_TIMESTAMP` is folded at planning, while the volatile `uuidv7()` never serves as an index condition. To bound a UUIDv7 key by time, build the lowest UUIDv7 of an instant, as infra's GenAI usage metrics do:

```sql
generation_id >= (
  lpad(to_hex((extract(epoch FROM CURRENT_TIMESTAMP - interval '27 hours') * 1000)::bigint), 12, '0')
  || '70008000000000000000'
)::uuid
```

## Soft deletes and views

An auditable entity is never hard-deleted. Its table carries the soft-delete columns, and the reads skip the deleted rows:

```sql
deleted_at timestamp with time zone, -- null = not deleted
deleted_comment text -- reason; required when deleted_at is set
```

A view can hold the filter every read applies. JSON Keys reads its keys through `active_keys`, a plain view that leaves out expired and revoked keys on every query, and writes to the `keys` table under it. Its [contributing guide](https://github.com/a-novel/service-json-keys/blob/master/CONTRIBUTING.md) covers that lifecycle.

A materialized view refreshed with `REFRESH MATERIALIZED VIEW CONCURRENTLY` needs a unique index, since PostgreSQL copies no index or constraint from the source table. Create it in the migration that creates the view, as for a `key_counts` view with one row per key usage:

```sql
CREATE UNIQUE INDEX key_counts_usage_idx ON key_counts (usage);
```

## Time

Write the current time as `CURRENT_TIMESTAMP`, the SQL standard form of `now()`. Both hold the time the transaction started. A statement that needs the clock at the moment it runs, such as two state changes in one transaction, uses `clock_timestamp()`, as GenAI's generations do.

## What a query returns

- A read of full rows uses `SELECT *`. bun maps the columns to the struct by its `bun:` tags.
- A write whose caller needs the row back ends with `RETURNING *`. The caller gets the stored row, server-generated values included, in one round trip.
- A write whose operation returns less names its columns in `RETURNING`.

```sql
UPDATE items
SET
  name = ?0,
  description = ?1,
  updated_at = ?2
WHERE
  id = ?3
RETURNING
  *;
```

[Go services](./go-services.md) describes what each kind of operation returns.

## Bounded reads

Every query that can return more than one row ends with an explicit `LIMIT`. An unbounded query loads the whole set into the service's memory, and no read assumes one page holds a whole set.

A list returned to a client pages with `limit` and `offset`, in the set's natural order. The same query returns the total as `count(*) OVER () AS total` on each row, as the template's item list above does. Window functions run before `LIMIT` and `OFFSET`, so the total counts every match, and the client pages from that one query. The core caps the limit. An empty page has no row to carry the total, so it reports 0.

`WHERE` runs before window functions. A count over rows the query then filters out sits in a subquery. This one counts each kind's labels across a project, then keeps the labels a delete names, so the core can refuse to delete the last of a kind. Its `LIMIT` is the number of IDs, the most rows it can match:

```sql
SELECT
  *
FROM
  (
    SELECT
      id,
      kind,
      count(*) OVER (
        PARTITION BY
          kind
      )::integer AS count
    FROM
      labels
    WHERE
      project_id = ?0
  ) AS kinds
WHERE
  id = ANY (ARRAY[?1]::uuid[])
LIMIT
  ?2;
```

More bounded shapes:

- **A sweep pages by key.** Each page starts after the last key of the one before (`id > ?0 ORDER BY id LIMIT ?1`), so it reads each row once however many pages it takes. It stops when a page comes back short.
- **Related rows come in the same query**, through a join or `= ANY (ARRAY[?0]::uuid[])`, never one query per parent row.
- **An existence check ends with `LIMIT 1`**, and its caller tests for any row. A test for exactly one row reads two unexpected matches as none.

## Ordered sets

A set ordered by a `position` column, such as the tasks of a project, keeps its order in SQL.

A schema cap bounds what a parent may hold. A check holds the position to a range, and a unique key on the parent and the position allows one row per position. The cap does not make the set small enough to read at once, so its lists still page.

```sql
-- Migration: the range and the unique key cap a project at 500 tasks.
CREATE TABLE tasks (
  id uuid PRIMARY KEY NOT NULL DEFAULT uuidv7(),
  project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  position integer NOT NULL CONSTRAINT tasks_position_check CHECK (
    position >= 0
    AND position < 500
  ),
  title text NOT NULL CHECK (title <> ''),
  -- A shift moves positions in one statement, so uniqueness is checked at commit.
  CONSTRAINT tasks_project_id_position_key UNIQUE (project_id, position)
  DEFERRABLE INITIALLY DEFERRED
);
```

A write that renumbers positions shifts a range in SQL instead of reading every row. The client sends the target position, and the statement that shifts clamps it, so no count is read before the write. `LEAST(?1, count(*))` turns a position past the end into an append. This insert shifts the tasks from there on and fills the gap in one statement, which the deferred unique key allows until commit:

```sql
WITH
  start AS (
    SELECT
      LEAST(?1, count(*))::integer AS position
    FROM
      tasks
    WHERE
      project_id = ?0
  ),
  shifted AS (
    UPDATE tasks
    SET
      position = tasks.position + 1
    FROM
      start
    WHERE
      tasks.project_id = ?0
      AND tasks.position >= start.position
  )
INSERT INTO
  tasks (id, project_id, position, title)
SELECT
  ?2,
  ?0,
  start.position,
  ?3
FROM
  start
RETURNING
  *;
```

A move clamps its target to `count(*) - 1`, the last place, and shifts the rows between the old and the new position by one toward the old one. A write past the range breaks the check. Its DAO turns that violation into a sentinel error, so the core can refuse the request.

## Batch writes

A batch operation applies its whole list in one statement: one round trip, and all of it or none. Pass each column of the list as `bun.List(values)` inside a typed array, `ARRAY[?1]::uuid[]`. bun expands the values into the array, and the cast types it. `bun.List` renders a nil or empty slice as `NULL`, so `ARRAY[?1]::uuid[]` holds one null element. Only an untyped `nil` fails. The statement returns at most one row per item, so the list's cap bounds it and its `RETURNING` takes no `LIMIT`.

An insert or an upsert zips its column arrays with `unnest`, which reads them side by side as rows:

```sql
INSERT INTO
  task_labels (project_id, task_id, label_id, note, updated_at)
SELECT
  ?0,
  data.task_id,
  data.label_id,
  data.note,
  ?4
FROM
  unnest(ARRAY[?1]::uuid[], ARRAY[?2]::uuid[], ARRAY[?3]::text[]) AS data (task_id, label_id, note)
ON CONFLICT (task_id, label_id) DO UPDATE
SET
  note = EXCLUDED.note,
  updated_at = EXCLUDED.updated_at
RETURNING
  task_id,
  label_id,
  updated_at;
```

A batch insert of ordered rows clamps its start as the single insert does, shifts the other rows by `cardinality(ARRAY[?2]::uuid[])`, and numbers its rows from 1 in request order with `unnest(…) WITH ORDINALITY`.

A batch update applies only when the parent holds every row it names, so it needs no transaction. A CTE counts the named rows the parent holds, and the `UPDATE` matches nothing unless that count equals the list's length. The core still compares the rows returned with the list to answer not found:

```sql
WITH
  data AS (
    SELECT
      *
    FROM
      unnest(ARRAY[?1]::uuid[], ARRAY[?2]::text[]) AS data (id, title)
  ),
  held AS (
    SELECT
      count(*) AS count
    FROM
      tasks
      JOIN data ON data.id = tasks.id
    WHERE
      tasks.project_id = ?0
  )
UPDATE tasks
SET
  title = data.title,
  updated_at = ?3
FROM
  data,
  held
WHERE
  tasks.project_id = ?0
  AND tasks.id = data.id
  AND held.count = (
    SELECT
      count(*)
    FROM
      data
  )
RETURNING
  tasks.*;
```

A batch delete matches its IDs with `= ANY` and closes every gap it leaves in the same statement: each later row moves up by the number of deleted rows before it. The parts of one `WITH` share a snapshot, so the `UPDATE` still sees the rows the `DELETE` removes and skips them by ID. An ID the parent does not hold deletes nothing and raises no error, so the core counts the rows returned.

```sql
WITH
  deleted AS (
    DELETE FROM tasks
    WHERE
      project_id = ?0
      AND id = ANY (ARRAY[?1]::uuid[])
    RETURNING
      *
  ),
  shifted AS (
    UPDATE tasks
    SET
      position = tasks.position - (
        SELECT
          count(*)
        FROM
          deleted
        WHERE
          deleted.position < tasks.position
      )::integer
    WHERE
      tasks.project_id = ?0
      AND tasks.id <> ALL (ARRAY[?1]::uuid[])
      AND tasks.position > (
        SELECT
          min(position)
        FROM
          deleted
      )
  )
SELECT
  *
FROM
  deleted;
```

## Review checklist

- One `.sql` file per DAO operation, embedded at package level, with `?N` parameters.
- `pnpm format` ran after the change.
- Every multi-row query has a `LIMIT`, and no query runs once per parent row.
- A client list returns its total from the same query, with `count(*) OVER ()`.
- A renumbering shifts a range in SQL, and its clamp sits in the shifting statement.
- A composite foreign key, rather than a read before the write, proves a referenced row shares its parent.
- A write whose row the caller needs ends with `RETURNING`.
- Columns use `text`, `timestamp with time zone` and `uuid` keys, required text refuses `''`, and every foreign key column has an index.
- A constraint the DAO maps to a sentinel has an explicit name.
- The current time reads `CURRENT_TIMESTAMP`, or `clock_timestamp()` where the statement needs the wall clock.
