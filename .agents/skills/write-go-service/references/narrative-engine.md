# Narrative engine specifics

Read this reference when routed here by [write-go-service](../SKILL.md), for work in
`app/service-narrative-engine`. The generic rules these passages apply live on
[Go services](../../../../docs/practices/go-services.md); this file keeps only what the narrative
engine adds.

## Data access

A constraint holds rows consistent with each other, such as a cell whose scene and layer belong to
its project, and the DAO maps its violation to a sentinel. A value derived from other rows, such as
a project's stored bytes, comes from the schema's triggers, so no DAO statement writes it.

`PgLayerKind` returns `{ID, Kind, Count}` for each layer a delete names. A whole-layer select there
would read every column only to compare the kind.

A cell upsert maps each of its foreign keys to its own sentinel:

```go
err = db.NewRaw(cellUpsertQuery, request.ProjectID, request.SceneID, request.LayerID /* … */).Scan(ctx, entity)

code, constraint := postgres.SQLState(err)

switch {
case code == pgForeignKeyViolation && constraint == "cells_scene_fkey":
    err = errors.Join(err, ErrCellUpsertSceneNotFound)
case code == pgForeignKeyViolation && constraint == "cells_layer_fkey":
    err = errors.Join(err, ErrCellUpsertLayerNotFound)
}
```

## Ownership and the project lock

Every by-ID query of a child matches its project too:

```sql
SELECT
  *
FROM
  layers
WHERE
  project_id = ?0
  AND id = ?1;
```

The ownership check is a DAO of its own, which answers in one query. Every core that needs it takes
it as a dependency:

```sql
-- pg.projectOwned.sql
SELECT
  1
FROM
  projects
WHERE
  id = ?0
  AND owner_id = ?1
LIMIT
  1;
```

```go
// PgProjectOwned reports whether a user owns a project. A missing project yields false with a nil
// error.
type PgProjectOwned struct{}

func (dao *PgProjectOwned) Exec(ctx context.Context, request *ProjectOwnedRequest) (bool, error) {
    // The span and the db handle open as in PgUserSelect.

    res, err := db.NewRaw(projectOwnedQuery, request.ID, request.OwnerID).Exec(ctx)
    if err != nil {
        return false, otel.ReportError(span, fmt.Errorf("execute query: %w", err))
    }

    n, err := res.RowsAffected()
    if err != nil {
        return false, otel.ReportError(span, fmt.Errorf("get rows affected: %w", err))
    }

    return n > 0, nil
}
```

The core runs it through the `checkProjectOwnership` helper, after validation and before any other
DAO call. On false it returns not-found, so a caller learns nothing about rows it cannot reach.
Every operation that does not lock the project checks ownership this way, a read that needs the
parent row anyway included: `ProjectGet` runs the helper, then selects the project by ID alone, and
never compares the owner of the row it read.

Every write to a project's content (its fields, beats, scenes, layers, cells and recaps) locks it,
which runs the project's writes one at a time, and checks ownership in the lock. `PgProjectLock`
takes the owner and the time the core passes, reports in the same `bool` whether it matched a row,
and the core runs it first in the transaction, through `lockOwnedProject`:

```sql
-- pg.projectLock.sql
UPDATE projects
SET
  edited_at = ?2
WHERE
  id = ?0
  AND owner_id = ?1;
```

An `UPDATE` holds the row lock `SELECT … FOR UPDATE` would, and also stamps the project's edit date,
which orders the owner's project list. A new content write stamps the date by taking the lock, and a
refused write rolls the stamp back with its transaction. Creating or deleting the project skips the
lock, and so does a picture write, which is cosmetic: it checks ownership through `checkProjectOwnership`
and leaves the edit date alone. narrative-engine's `TestProjectWriteLock` parses `internal/core` and
fails on a service that builds an insert, update, upsert, delete or move request before
`lockOwnedProject`, outside its exemptions; its CONTRIBUTING states the rule.

Collaboration will widen who may act on a row, and that rule then changes in these two DAOs alone.

## Core

The ownership check is a preflight helper, and `lockOwnedProject` has the same shape around the
lock. Their DAO interfaces are declared once and exported, in `common.go` (`ProjectOwnerDao`,
`ProjectLockDao`, `ProjectBytesDao`):

```go
// ProjectOwnerDao checks that a user owns a project.
type ProjectOwnerDao interface {
    Exec(ctx context.Context, request *dao.ProjectOwnedRequest) (bool, error)
}

type projectOwnershipOpts struct {
    projectID uuid.UUID
    ownerID   uuid.UUID
}

func checkProjectOwnership(ctx context.Context, daoOwner ProjectOwnerDao, opts projectOwnershipOpts) error {
    ctx, span := otel.Tracer().Start(ctx, "core.checkProjectOwnership")
    defer span.End()

    owned, err := daoOwner.Exec(ctx, &dao.ProjectOwnedRequest{ID: opts.projectID, OwnerID: opts.ownerID})
    if err != nil {
        return otel.ReportError(span, err)
    }

    if !owned {
        return otel.ReportError(span, ErrProjectNotFound)
    }

    return nil
}
```

A cap an Epic sets as configuration returns a `FieldError`, a typed error that names the field's
path and the rule it broke and unwraps to `ErrInvalidRequest`. The handler passes the error through
narrative-engine's `tagField`, which names the field under the problem's `invalidFields`, as golib
names the fields a validator refuses. A check over a whole document, such as how deep it nests,
returns the same error.

```go
err := validate.Struct(request)
if err != nil {
    return nil, otel.ReportError(span, errors.Join(err, ErrInvalidRequest))
}

// A batch larger than a project can hold fits none, whatever the project holds.
if len(request.Instances) > service.caps.InstancesPerProject {
    return nil, otel.ReportError(span, &FieldError{Path: "instances", Rule: ruleMax})
}
```

`ProjectLanguages` lists the languages, and the `language` tag checks a value against it. The
`layerkind` tag accepts a kind when `schemas.Content(kind)` finds its content schema.

```go
var ProjectLanguages = []string{"en", "fr"}

func ValidateLanguage(fl validator.FieldLevel) bool {
    return slices.Contains(ProjectLanguages, fl.Field().String())
}
```

The batch operations are `ScenesCreate` and `PgScenesInsert`, `ScenesUpdate`, `ScenesDelete`,
`CellsWrite`. The single route's 422 names each invalid field as its own body does, `title` and not
golib's `scenes[0].title`, through narrative-engine's `itemFields`. A move stays single. The client
chooses how much each request carries, and balances bandwidth and load itself. A batch whose parent
holds a configured number of rows is bounded by that cap instead, checked as a configured cap is:
narrative-engine's `InstancesCreate` takes as many instances as a project holds. A list keyed by a
pair gets a custom tag, such as `uniquecells`.

The client sent a cell's content, so a cell write answers `WrittenCell{SceneID, LayerID,
UpdatedAt}`, and its upsert returns those columns alone. Project creation inserts the project and
the layers every project must hold, and no scene. The client adds the first scenes through
`ScenesCreate` next, as it adds any later one.

The kind read runs before the layer delete, so the delete does not map its not-found sentinel
again.

**A rule over a set of values reads one table.** `requiredLayers` maps each kind a project always
holds a layer of to the name a new project gives that layer. Project creation seeds one layer per
entry, in sorted kind order since Go randomizes map iteration, and every delete checks the same
table, answering one generic `ErrRequiredLayer`.

**Keep the last required item, not the item type.** A project may hold several layers of a
required kind, and a delete refuses only when it would remove every remaining one. The count is
mutable state, so the core reads it under the project lock: read before it, two concurrent deletes
could each leave one layer and together leave none. `PgLayerKind` returns `{ID, Kind, Count}` for
each layer the delete names, `Count` being how many layers of the project share the kind:

```go
var requiredLayers = map[string]string{
    LayerKindManuscript: "Manuscript",
}

func keepRequiredLayers(kinds []*dao.LayerKind) error {
    deleting := lo.CountValuesBy(kinds, func(kind *dao.LayerKind) string { return kind.Kind })

    for _, kind := range kinds {
        _, required := requiredLayers[kind.Kind]
        if required && deleting[kind.Kind] == kind.Count {
            return fmt.Errorf("%w: the last %s layer", ErrRequiredLayer, kind.Kind)
        }
    }

    return nil
}
```

## Handlers, telemetry, limits and tests

- A single write and its batch take their own routes, with the same methods: `POST`, `PUT` and
  `DELETE /v1/scene` act on one scene, and the same methods on `/v1/scenes` on a batch.
  `GET /v1/scenes` stays the list, and a move keeps its own route, `POST /v1/scene/move`.
- narrative-engine's `newIDs` generates UUIDv7s with `uuid.Must(uuid.NewV7())`, since `uuid.NewV7`
  fails only when `crypto/rand` does: a helper that cannot fail takes no context and opens no span.
- N pods let a caller hold N times `REST_MAX_STREAMS_PER_CALLER` streams on the narrative engine.
- narrative-engine's DAO tests move the inserts of cases that fill several tables into an
  `insertFixtures(ctx, t, …)` helper in `utils_test.go`.
