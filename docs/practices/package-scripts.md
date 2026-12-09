# Package scripts

Every repository answers to the same three kinds of commands. The [`a-novel` CLI](/cli/test-build) tests, builds and runs any repository. pnpm scripts carry what only the repository knows, such as its linters, formatters and code generators. Raw `go` and `git` cover the rest. A pnpm script exists only where it adds something the CLI cannot know, and its name says how much of the repository it covers, so `pnpm format` means the same thing everywhere.

## When a script earns its place

A script earns its place when it carries something particular to the repository: a local package, a config file, a fixed set of arguments, or a hook a tool calls by name. Strip the repository-specific part from a script: when only an `a-novel` call is left, delete the script and run the CLI directly.

Scripts that stay:

- **The invocations `a-novel` discovers.** `a-novel test` runs every `test` and `test:*` script, and `a-novel build` every `build` and `build:*` script, such as `vite build` with the repository's config.
- **Lint, format and generate**, which have no CLI verb: `lint:go`, `format:proto`, `generate:go` and the like.
- **The hooks releases call**, such as `prepublish:doc`, which carry the repository's stamp prefixes and files.

Releases are cut in CI by the release workflow, never by a script, so a repository keeps no `publish:*` script.

## Naming: umbrella verbs and lanes

A bare verb, such as `format`, `lint`, `build`, `generate` or `test`, does everything that verb covers in the repository. A script limited to one language or tool, a lane, takes a suffix: `format:go`, `lint:proto`, `format:js`.

- **Several lanes: the verb chains them.** A service holds Go, Protobuf and a JavaScript client, so `format` runs `format:go`, `format:proto` and `format:js`, and `lint` does the same. A `format` that only runs Prettier leaves the Go unformatted, and the contributor trips `lint-go` in CI.
- **One lane: the verb stays bare.** A JavaScript-only repository such as nodelib, or a Prettier-only one such as workflows, does everything under `format` and `lint`. A `:js` alias there adds nothing, since the suffix only tells lanes apart.
- **Name a lane by what it runs.** `:js` runs ESLint, the type checker and Prettier on a real JavaScript or TypeScript package. A lane that only runs Prettier over docs and config, in a repository without JavaScript such as golib, is `:prettier`.

```json
{
  "format": "pnpm format:go && pnpm format:proto && pnpm format:js",
  "format:go": "go mod tidy && go tool -modfile=golangci-lint.mod golangci-lint run ./... --fix",
  "format:proto": "go tool -modfile=buf.mod buf format -w && go tool -modfile=buf.mod buf dep update",
  "format:js": "prettier --write . --config prettier.config.ts"
}
```

## Scripts CI and releases call

CI calls a lane, never an umbrella. The `lint-js` job runs on a Node.js runner without Go or buf, through the `lint-node` action, so it names the Node.js lane: `lint:ci`, which builds what the lint needs and then runs the Node.js linters, or `lint:prettier` in a Go library. The `lint-go` and `lint-proto` jobs call their tools directly. When you turn a bare `lint` into an umbrella that includes Go, point the repository's `lint-js` job at the Node.js lane in the same change, or CI fails.

A script ending in `:ci`, such as `test:ci` or `lint:ci`, is tailored to the pipeline. `a-novel test` and `a-novel build` skip it.

A release runs the repository's `prepublish:doc` script, when it has one, between the version bump and the release commit. Its children call `a-novel publish stamp`, which rewrites each `<prefix>vX.Y.Z` in the named files to the new version. The prefix is a regular expression, and a stamp that matches nothing fails, so a stale pattern shows before the release:

```json
{
  "prepublish:doc": "pnpm prepublish:doc:readme && pnpm prepublish:doc:openapi",
  "prepublish:doc:openapi": "a-novel publish stamp 'version: ' openapi.yaml",
  "prepublish:doc:readme": "a-novel publish stamp 'a-novel/service-json-keys/[a-z0-9/-]+:' README.md"
}
```

## Go tools and their modfiles

Each Go tool a repository runs is pinned in its own modfile, named after it: `golangci-lint.mod`, `buf.mod`, `gotestsum.mod`, `govulncheck.mod`, `mockery.mod`. A tool's dependencies then stay out of the module's `go.mod` and out of each other's. CI's actions read the same files, so a local run and CI run the same versions.

Each script is a one-line wrapper over the raw form, which stays valid and names the modfile it comes from:

```bash
go tool -modfile=golangci-lint.mod golangci-lint run ./...
go tool -modfile=buf.mod buf format -w
go generate ./...
```
