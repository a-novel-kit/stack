# Code comments

A comment tells its reader what an element does and how to use it, never how it is implemented. Most code needs none. The project documents carry the wide view: the architecture, the layers, the reasons behind the system's shape. A comment carries the local detail they cannot, such as the invariant at the line that enforces it. Sentence craft follows [Writing](./writing).

## What deserves a comment

A comment clears one of two bars:

1. **It describes the repository's own logic:** type and function docs, package roles, domain invariants.
2. **It explains a behavior particular to this repository:** a constraint, a workaround or an ordering the reader cannot see in the code in front of them.

Orientation counts toward the first bar. In a long function or file, one line naming each logical movement lets a contributor grasp the shape before reading it. Give each movement one line, and nothing inside it unless a line surprises. Clustered or line-by-line comments bury the signal as badly as none.

Everything else is noise:

- **A convention that holds across the organization.** Compose files never declare sibling services, because the tooling resolves them: that is documented once, in the tool that implements it. Copies in each repository drift. When a reader could be surprised, fix the central document.
- **The global picture.** The architecture and the reason the system is shaped this way belong to the repository's `CONTRIBUTING.md` and to the [architecture pages](/architecture/). A comment re-explaining them duplicates a document that then drifts.
- **What the code already says.** When the surrounding lines answer the question, the comment restates them. `depends_on` already shows the order; only the reason for a surprising dependency earns a comment.
- **The members of an open set.** A comment listing the fields a profile holds goes stale with the next field. Name the set, as "the visitor's public profile", and let the code list its members. Write "It validates all token claims against the configuration registered for the given usage", not "It validates signature, expiry, issuer, audience and subject against the config".

The test: a new contributor with only this repository checked out today. Does the comment teach them something true, local, and not already on their screen?

Comment language source files, such as `.go`, `.ts`, `.svelte`, `.sql`, `.sh` and `.proto`, and configuration files that encode project logic. Leave tool configuration, such as `.golangci.yaml`, `.prettierrc` or `renovate.json`, to its tool's documentation. Leave generated files alone: protobuf output, mocks, migrations a tool generates. The [Protobuf](./proto) and [REST API](./rest-api) pages hold the comment rules of `.proto` files and `openapi.yaml`.

## Document each element where it is

Every exposed element documents itself: a type, a function, a target, a value, a field. A section header listing its targets, a type doc enumerating its variants, a struct doc itemizing its fields all put the doc in the wrong place. The reader looks at the element and finds nothing, while its description sits paragraphs above with the others. This holds for enum values, interface methods and struct fields alike.

## What to document first

**Exported symbols** come first. Write for someone using the API, not maintaining it: what the symbol does and how to use it. Leave out the internals, and never restate the name: `// Foo returns foo.` says nothing. Every exported type gets a type doc, request and option structs included, even when each field has its own comment. The field docs explain the fields; the type doc explains the whole.

A doc comment rarely needs more than two short paragraphs. Move the rest into a list, under a heading, or into a comment beside the code it explains.

An exported symbol documents its contract, the capability it needs, not how one caller supplies it. "A GitHub App with write access to Checks" serves every caller. "The `AGENT_BOT_CLIENT_ID` secret" ties a reusable component to one deployment and misleads the next caller.

**Internal symbols** follow the same rules, for a maintainer who must change them safely, and more briefly.

**Inline comments** go only where the logic is not obvious. Ask whether a competent developer in this language would understand the line without one. Language constructs, a library's documented behavior and restatements of the code are noise.

**An interface and its implementation**: document the interface thoroughly, since that is what users read. The implementation's doc serves maintainers: keep it short, or omit it when the interface covers everything. Never copy the same explanation onto both.

**A data struct** groups its fields by category, whether it binds a table, a request, a model or a page. Identifiers come first, then the fields that place or classify the entity, then its content, then metadata such as timestamps. A blank line separates the groups. Document each field whose name leaves its meaning open, and leave common fields, such as `ID` or `CreatedAt`, bare:

```go
// Session is one login on the account platform, joined by the OAuth clients
// that sign in through it.
type Session struct {
	bun.BaseModel `bun:"table:sessions"`

	// ID is the JTI of the refresh token that opened the session.
	ID uuid.UUID `bun:"id,pk,type:uuid"`
	// UserID is the account the session signs in.
	UserID uuid.UUID `bun:"user_id,type:uuid"`

	// UserAgent is the User-Agent of the device's browser, empty when unknown.
	UserAgent string `bun:"user_agent"`
	// City is the city of the device, empty when not recorded.
	City string `bun:"city,nullzero"`

	CreatedAt time.Time `bun:"created_at"`
	// ExpiresAt is when the session ends. It never changes.
	ExpiresAt time.Time `bun:"expires_at"`
}
```

**A package doc** states the package's role when its purpose is not self-evident: where it sits in the codebase, which layer it belongs to, how it relates to its neighbors. Leave its features out, since they change while the role stays. Read the adjacent packages before writing it. When you cannot tell the package's layer, find out before you write: a wrong package doc is worse than none.

## Scripts and entry points

A file that runs a sequence of steps, such as a shell script, a `main.go` or a job runner, documents itself in three layers:

1. **A top comment** says what the file does as a whole, in one to three sentences. In shell it follows the shebang. In Go it is the package doc before `package main`, never a comment on `func main()`, which Go's tools read as a function doc. A `cmd/` package with several entry points says which role this one serves and names the others.
2. **A step comment** before each logical phase orients the reader. A phase hiding a non-obvious sub-step, such as a chain of dependency wiring, gets one line on its purpose, not its mechanics.
3. **Section separators**, such as `# ---- Section name ----`, split the major steps of a long file.

## Explain the domain once

An API often works with a concept, a format or a standard a competent developer may not know. Explain it once, at its first appearance in the public API, usually the package doc or the first exported type that depends on it. Later uses take the term for granted. One or two sentences answer what it is and what the caller does with it. Name the standard that governs it, such as an RFC, and leave the rest to it.

- **An encoded value** in a `string`, a `[]byte` or another primitive says what it holds, in which format, and how to produce or consume it when that is not obvious. `// The JWT token.` tells the caller nothing; `// Token is the signed compact JWT (base64url header.payload.signature) returned by Sign.` does.
- **A type parameter** under a domain contract states that contract in terms the caller can act on: "C must be JSON-serializable and match the struct embedded at signing time", "T must implement proto.Message", "Row must have fields matching the SQL columns selected by this query".
- **A trust boundary** is documented in the package doc or at the main entry point: what data leaves the process, which side holds the secrets, what runs locally. "Signing is performed server-side; private keys never leave the service." "Verification is done locally using cached public keys, with no network call per token."

## Describe the code as it is

A comment describes the code in its current form, never the change that produced it. The reader has no access to what the code used to be, and a reference to that past rots the moment the change merges. Ask: if this were the first commit introducing the file, would you write this comment? If not, delete it or rewrite it in the present tense. That rules out:

- **Change narrative:** "now that X is removed", "the new model", "was previously", "dropped in the rewrite".
- **Comparisons to deleted code:** "matches the old bash script", "same default the script used".
- **Pointers outside the code:** "per spec §6.4", "see PLAN.md", "see #50", "the Stage-2 gate". Fold the rationale into the comment, as if the plan behind the code never existed.
- **Removal notes**, whose only content is that something used to be there.

Keep the rationale and drop the history. "Uses `--no-deps` to avoid podman-compose's broken `depends_on` wait" lasts. "Mirrors the lessons from the old CLI's `--no-deps` handling" carries the same fact, but only for someone who remembers the old CLI.

Two exceptions name the future or the outside:

- **A placeholder** for planned work is a self-contained `TODO` or `FIXME` on the provisional line, describing what is missing in its own terms: `TODO: always returns success; compute the real result`. The surrounding doc still describes what the code does today.
- **A patch or a temporary workaround** may link the issue that tracks it. Write the full URL, `https://github.com/<org>/<repo>/issues/<n>`, and end the marker with `Tracked in <url>`. A bare `#N` in source names no repository and opens nothing.

## By language

### Go

- **Doc comments** sit right above the declaration, with the symbol's name near the start: as the plain subject, `// Foo holds…`, or with an article, `// A Foo holds…`. Readers scanning `go doc` orient on it, so `// Holds…` and `// This function…` are wrong.
- **Package docs** of a library package live in a dedicated `doc.go` at the package root. A command package keeps its doc right before `package main` in `main.go`.
- **Errors**: document every exported error variable by the condition that returns it, and say whether it is returned or only logged. Go returns errors: never write "throws", "raises" or "panics" for a returned error, since a Go panic is a different behavior.
- **Enums**: the type doc says what the enum represents and how it is used. Each constant documents what its own value means.
- **Interfaces** document the type and each method. An implementation refers to the interface instead of repeating it.
- **Links** use godoc syntax: `[Symbol]`, `[Type.Field]`, `[package.Symbol]`. A link to an unexported symbol from another package, or into an `internal` package the current one cannot import, resolves nowhere; describe the relation in prose.
- **Sentences**: a type, function or variable doc is a complete sentence. A field doc may be shorter, but opens with a noun phrase, "Validation overrides to apply", never a bare "Optional…" or "Required…".

### Shell

The shebang comes first, then a comment block with the script's purpose and usage. `# ---- Section ----` separators split its phases, and a variable whose purpose or format is not obvious gets a comment. The [Bash](./bash) page holds the rest of the script conventions.

### YAML

Comment a field whose meaning, valid values or constraints are not obvious from its key. Leave self-explanatory keys bare.

### TypeScript and Svelte

Exported functions, types and components take a JSDoc block, `/** … */`. A Svelte component whose role is not obvious says it at the top.

## Keeping comments true

A wrong comment is a liability. Each time you write or touch one:

- **Verify it against the code.** Check claims about initialization in the constructor: "pre-fetches" and "caches on creation" are often lazy in fact.
- **Use the terms already in use** where the concept is described elsewhere, such as the interface or another file.
- **Rephrase freely.** Rewrite an awkward or misleading comment, a whole section if needed, rather than preserve it out of caution.
- **Respect the scope.** Asked to document one function, document it, fix obvious inconsistencies nearby, and stop.
- **Re-read the result.** Each comment adds a fact, and the file reads as one voice.

## Deep dive: sweeping existing comments

A pass over the comments of a whole repository, or of several, fails in ways that new code does not.

**Check the tree, not your diff.** Your diff answers whether you changed something correctly, never whether you found everything. When the rules tighten during a sweep, every comment the earlier pass left alone needs a second look, and only a full re-scan finds them. Measure the tree you are sweeping: a search over a sibling checkout reports whatever branch it is on.

**A search finds candidates; reading classifies them.** Words such as "would", "rather than" or ", not " point at likely counterfactuals and contrasts. A comment sentence over 32 words, or with four or more commas and semicolons, points at one that strings clauses together. The worst findings match no pattern: change narrative ("fixed in v1.4.5"), aggregate blocks above the elements they describe, and comments that contradict the code. Read the block each match brings into view.

**Expect wrong comments.** Trimming forces you to read the code underneath, and a sweep routinely turns up inverted parameter descriptions, helpers that no longer exist and docs attached to the wrong function. Fix the comment, leave the code, and list the corrected claims apart from the rewording in the pull request: a reviewer skims rewording and checks a corrected claim.

**Regenerate after a comment in a generating source.** A `.proto` comment flows into the generated Go, and the `generated-go` CI job fails on the drift. Run the repository's generate script and commit its output with the change.

**A comment-only diff may move code.** Removing a trailing comment lets `gofmt` re-align a struct or a constant block, and removing the comment above a one-element `var (…)` group makes `gofumpt` collapse it. Name those hunks in the pull request description, since an unexplained code hunk costs a reviewer more than it saves.
