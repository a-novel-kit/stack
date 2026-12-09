# Versions

Every repository in both organizations carries its own version, and the repositories build on each other's releases. Services use `golib`, `jwt` and each other's Go clients, platforms use uikit, nodelib and the services' JavaScript clients, and production runs each service's images. A change that crosses repositories lines its versions up before anything merges, so every `master` builds from released code alone.

## How repositories depend on each other

A version is a `vX.Y.Z` git tag on a repository's `master`, cut in CI as [Releases](/process/releases) describes. A consumer records the exact version it builds with, so every upgrade is a change someone reviews:

| Consumer                      | Records                                                                      |
| ----------------------------- | ---------------------------------------------------------------------------- |
| Go code                       | the released tag in `go.mod`, such as `golib v0.68.0`                        |
| JavaScript code               | a version or a range in `package.json`, resolved exactly in `pnpm-lock.yaml` |
| Workflows                     | the release tag in `uses:`, such as `a-novel-kit/workflows/...@v1.87.2`      |
| Compose files and Dockerfiles | a first-party image's tag and digest, never `latest` or a branch             |
| Production                    | each service image's `tag@digest`, in a-novel/infra                          |

A `go.mod` holds no `replace` directive, so the whole dependency graph rebuilds from `go.mod` alone.

Renovate brings each release to its consumers. It opens a pull request in every consumer that bumps the pin and runs the follow-up tasks, such as `go mod tidy` or the proto generation. A released version reaches a consumer's `master` only through that pull request. Production is the one exception: a service or platform release pins its own images in a-novel/infra, as infra's [Release a service](https://github.com/a-novel/infra/blob/master/docs/runbooks/deployments.md#release-a-service) runbook describes. [Dependency updates](/process/dependency-updates) covers how Renovate's pull requests merge.

## Order a cross-repository change

A dependency **A**, such as `golib`, and its consumer **B**, such as a service, often change together. B can only build on what A has published. The rule follows:

**The dependency merges and releases first. The release then reaches the consumer's `master` through Renovate, and only then does the consumer merge.**

1. Merge A's pull request, then release A. Nobody opens a release pull request: someone with release rights runs A's release workflow, which tags `vX.Y.Z` and publishes it.
2. Bring the release to B's `master` through Renovate, as [the next section](#bring-a-release-through-renovate) shows.
3. Rebase B's branch on `master`. B's diff now holds only the feature, and its CI runs on the released version.
4. Merge B's pull request. Production now runs released versions only.

A and B never share an Epic. An Epic lands whole, and B needs A published before it can build, so dependent work ships as a sequence of Epics. [The board](/process/board) explains how stages order them.

A chain repeats the steps one level up. When B is itself a dependency of a repository C, B releases in turn, Renovate bumps C, and C merges. Chains merge from the bottom up.

Write the order down in B's pull request description, so nobody loses it:

```text
1. golib#NNN (adds X)            → merge → release v0.68.1
2. service-foo#MMM (uses X)      → Renovate bumps golib, rebase, merge
3. golib#PPP (removes old X)     → after #2 ships → release v0.69.0
```

## Build against an unreleased dependency

While A's pull request is still open, B's branch can build on A's code. Pin B to the commit on A's branch, which Go records as a **pseudo-version**:

```bash
# In B, on B's branch, after pushing A's branch:
go get github.com/a-novel-kit/golib@<commit-sha-on-A-branch>
go mod tidy
# go.mod now reads like
#   github.com/a-novel-kit/golib v0.68.1-0.20261205140000-abcdef123456
```

- Pin a commit SHA, never `@<branch>`. A branch name resolves to whatever its tip is when you run `go get`, while a SHA stays put.
- Run `go get` and `go mod tidy` again after each push to A's branch, so B builds on the latest A.
- Only a draft pins a pseudo-version. Before you mark B ready, A releases, its release reaches B's `master` through Renovate, and B's rebase drops the pin commit. A reviewer may approve and merge a ready pull request, so a ready one never pins a commit.

A pseudo-version must never merge. It names a commit on a branch: a squash merge leaves that commit off `master`, and GitHub serves it only for a while once the branch is gone. A merged pseudo-version is a build nobody can reproduce from tags, and Renovate never moves it. No CI check refuses one. The `check-dependencies` check holds any pull request that changes `go.mod` until a reviewer adds the `allow-dependency-change` label, and a reviewer never adds it on a pseudo-version.

## Bring a release through Renovate

A feature branch never pins a release itself. Renovate merges bumps in every consumer all day, so a pin commit in a feature branch conflicts with each one that touches the same lines. The pin also asks the feature's reviewer for the `allow-dependency-change` label, and mixes a version bump into a feature diff.

1. **Dispatch Renovate in each consumer** once the release's publishing run has finished, and wait for its bump pull request:

   ```bash
   CONSUMER=a-novel/service-json-keys
   gh workflow run renovate.yaml --repo "$CONSUMER"
   ```

   A run started while the packages still publish sees only those already out, and splits a package family across versions. uikit 0.21.0 reached Studio and Account without `uikit-tokens` that way, so the new label tokens resolved to nothing. When that happens, dispatch again once publishing ends.

2. **Let a green bump land.** Its auto-merge queues it. A pre-1.0 uikit update waits for a maintainer, since a uikit minor may break its consumers:

   ```bash
   PR=123
   gh pr review "$PR" --repo "$CONSUMER" --approve
   gh pr merge "$PR" --repo "$CONSUMER" --auto
   ```

3. **Fix a red bump on its own branch.** When the release needs a code change in the consumer, such as a visual change a consumer's tests pin, push only that migration onto Renovate's branch, right after its last rebase. [Dependency updates](/process/dependency-updates) covers red bumps in detail.
4. **Rebase the feature branch on `master`** once every bump has merged. The branch keeps the feature alone, with no pin and no lockfile change. When the rebase conflicts with the migration, the feature repeated it: keep `master`'s side.

The path takes longer than a pin in the feature branch. In exchange, nothing conflicts, the feature needs no dependency label, and each review reads one kind of change.

### The pnpm release age

pnpm installs a package only once it is older than its minimum release age, one day by default. Every workspace exempts the `@a-novel` and `@a-novel-kit` scopes in `minimumReleaseAgeExclude`, since the release proof stands in for the wait, so a fresh first-party release installs at once.

A fresh third-party release still waits. To take one early, exempt it by exact version in `pnpm-workspace.yaml`, one entry per package. pnpm also rejects the outgoing pin while it is still too fresh, so bump in two steps:

1. Add the new versions next to the old ones, then run `pnpm install`.
2. Remove the old entries, then run `pnpm install --frozen-lockfile`.

Never merge `pnpm-lock.yaml` by hand during a rebase. At each conflicting commit, take the upstream lockfile with `git checkout --ours pnpm-lock.yaml`, then run `pnpm install`. When pnpm refuses a version for its age, exempt only the versions it names, and only while installing. Restore the commit's `pnpm-workspace.yaml`, check `pnpm install --frozen-lockfile` passes, then continue the rebase. The relaxed policy never reaches a commit.

## Change a shared contract in stages

A breaking change to something other repositories use never lands as one pull request that flips old to new. It ships across releases, so there is always a window where both work. Shared contracts include:

- an exported symbol of a library, such as `golib`, `jwt` or a service's `pkg/go` or `pkg/js` client;
- a proto message or RPC, and a REST endpoint;
- a database schema another reader relies on;
- an environment variable or setting a service image reads.

A breaking change is fine when it earns its place: a better API, a security fix that needs a new signature, a helper a newer dependency now covers. What matters is knowing every consumer before you start.

### Find every consumer first

Before you write the first pull request, search the workspace for every use of what you change. The search sizes the work: one consumer is a different change from ten, and the search costs the same either way. It also gives you the list of consumers to migrate, so none is found broken after the removal.

Search both `app/` and `kit/` from the workspace root:

```bash
# A Go function, type or constant: the name catches every import path.
grep -rn "SymbolName" app/ kit/ --include='*.go'

# A proto message or RPC.
grep -rn "MessageName" app/ kit/ --include='*.proto' --include='*.go'

# A REST endpoint path or query parameter.
grep -rn 'apiPath' app/ kit/

# A renamed type: search the old and the new name.
grep -rn "HttpConfig\|HTTPConfig" app/ kit/ --include='*.go'

# A field of an exported struct, composite literals included.
grep -rn "\.FieldName\|FieldName:" app/ kit/ --include='*.go'

# A setting a service image reads: every compose file and test harness.
grep -rn "SETTING_NAME" app/ kit/ \
  --include='*.yaml' --include='*.yml' --include='*.ts'
```

A removed setting breaks every stack that still configures the image through it, in both organizations, not only production. Platform Studio's end-to-end compose file runs `service-genai/standalone-grpc`, for one. When genai v0.12.0 dropped `POSTGRES_DSN`, a consumer's compose file that still set it broke on the Renovate bump.

Paste the list of consumer files into the dependency's pull request description, under a heading such as "Consumer migration follow-ups", so it travels through review.

When nothing in either organization uses an exported symbol of a library, remove it in one minor release with a migration guide, and skip the stages below.

### Expand, migrate, contract

1. **Expand.** Add the new path beside the old one, which keeps working unchanged. Release it as a `feat:`, since nothing breaks yet. The old path's doc names its replacement: "Prefer NewThing."
2. **Migrate.** Move each consumer from the list to the new path, one pull request per consumer, each built on the Renovate bump that brought the expanded release. Tick consumers off as their pull requests merge. An empty list means the removal is safe.
3. **Contract.** Once no consumer uses the old path, a pull request in the dependency removes it. This removal is the breaking change, marked with a `BREAKING CHANGE:` footer as [Git](/process/git) describes. It releases as a minor with a [migration guide](/process/releases), since a small break never takes a major.

The expand step marks no Go doc comment or proto comment `Deprecated:` while any consumer still uses the path. staticcheck's SA1019 check fails a consumer's lint on a deprecated symbol, so the Renovate bump that brings the release would go red. An OpenAPI `deprecated: true` and a JSDoc `@deprecated` fail no consumer's check, so they stay.

### Per contract

| Contract      | Rules                                                                                                                                                                                                                                                                                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Go public API | Never change a signature in place. A retired last positional parameter becomes variadic, and any other new form takes a new name.                                                                                                                                                                                                                            |
| Proto         | Never reuse a field number or change a field's type. Name the replacement in the old element's comment, with no `deprecated = true` option, since protoc-gen-go turns it into a `Deprecated:` comment. `buf breaking` enforces much of this. [Protobuf](/practices/proto)                                                                                    |
| REST          | An optional request parameter and an added response field break nothing. Removing or repurposing either breaks clients. Moving a refusal to another status, such as 400 to 422, changes the contract too: a client accepts both codes until the service release that sends the new one is deployed, then drops the old one. [REST APIs](/practices/rest-api) |
| Database      | Add first: a nullable column, a table, an index. A destructive migration ships only once no code reads the old shape. [Migrations](/practices/migrations)                                                                                                                                                                                                    |

A service or platform release whose commits announce a breaking change does not deploy on its own: infra's pin pull request waits for a maintainer, who approves it once every caller runs a version that handles the change.

## When a cross-repository change goes wrong

A published release never changes, so recovery rolls forward with a new release.

| Symptom                                                   | Do this                                                                                                                                              |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| A consumer's pull request still pins a pseudo-version     | Release the dependency, land Renovate's bump in the consumer, rebase, push.                                                                          |
| The dependency released, and a consumer never received it | Dispatch Renovate in the consumer and land its bump.                                                                                                 |
| A released version is broken                              | Cut a patch that reverts the change, or roll back the Epic, which lands reverting commits and releases again. Never delete a tag a consumer may pin. |
| The removal broke a consumer nobody listed                | Migrate that consumer and release it. Until then, it stays on the previous release of the dependency.                                                |

An Epic that landed only in part, or a release train that stopped halfway, is covered in [The board](/process/board) and, for admins, in [Epics](/sysadmins/epics).

## Checklist

- Order the work from the dependency up, and write the order in the consumer's pull request.
- Pin a draft consumer to the dependency's commit SHA, never a branch or a `replace`.
- Stage a breaking change, and search both organizations for consumers before the first pull request.
- Merge the dependency, release it, land Renovate's bump in each consumer, then rebase and merge the consumer.
- Never merge a pin to a pseudo-version, a branch or `latest`.
