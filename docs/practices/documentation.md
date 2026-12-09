# Documentation

Each fact about A-Novel has one home, chosen by the reader who needs it. A README tells someone how to install, configure and call a project. A `CONTRIBUTING.md` tells a contributor how that repository works. This guide holds everything shared between repositories. A reader then finds a fact where they look first, and nobody keeps two copies in sync. Sentence craft follows [Writing](./writing).

## Where each document lives

| Knowledge                                                                                                              | Home                                                                                           |
| ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Practices shared across repositories, or across a repository kind; the architecture, the process, tool setup, runbooks | This developer guide, the stack's `docs/`, published at `https://a-novel-kit.github.io/stack/` |
| UI and UX rules and practices                                                                                          | uikit: its Storybook MDX pages and its `CONTRIBUTING.md`                                       |
| A repository's own role, architecture, practices, contributor workflow and design notes                                | The repository's `CONTRIBUTING.md`, which may link a deeper page in its own `docs/`            |
| How to install, configure and call a project                                                                           | The repository's `README.md`                                                                   |
| The local detail of one element, such as the invariant at the line that enforces it                                    | A [code comment](./code-comments)                                                              |
| The security policy, the code of conduct, the pull request and issue templates                                         | Each organization's `.github` repository                                                       |

A README holds install, configuration and consumer usage only: usage snippets, "Using this template", "Running locally" and the short catalog of a project's packages or actions are usage. Everything about how the project works inside goes to its `CONTRIBUTING.md`.

The organizations' own documents, both taxonomies and the board lifecycle, live in this guide under [Architecture](/architecture/) and [How we work](/process/). Their old files keep a one-line pointer to their new page.

GitHub shows the organization's `SECURITY.md` and `CODE_OF_CONDUCT.md` on every repository that lacks its own, so a repository adds neither. Each organization keeps its own copy in its `.github` repository, so a change to the security contact edits both, along with the enforcement contact in both copies of `CODE_OF_CONDUCT.md`. That line is the Covenant's placeholder, so the rest of the text stays word for word. The code of conduct is the Contributor Covenant, word for word: a change to it is organization policy, never a repository edit.

State each fact once, in its natural home, and link it from anywhere else that needs it. The same explanation in two places is two copies to keep in sync, and a reader meeting it twice wonders what changed between them. A repeat earns its place only when it goes materially deeper: an overview names a mechanism, and the deep section takes it apart.

## Readers and their questions

Every section answers a question one reader holds. A section that answers none of them goes.

| Reader          | Question                                               | Reads             |
| --------------- | ------------------------------------------------------ | ----------------- |
| Operator        | How do I run this?                                     | `README.md`       |
| Integrator      | How do I call this from my own code?                   | `README.md`       |
| Contributor     | How does this repository work, and how do I change it? | `CONTRIBUTING.md` |
| Any team member | How do we work, and how do I set up?                   | This guide        |

## README

A README follows one shape in every repository of both organizations, so a reader knows where to look. The [`service-json-keys`](https://github.com/a-novel/service-json-keys) README shows it for a service, and the [`golib`](https://github.com/a-novel-kit/golib) README for a library.

### The header

```md
# <Title>

<One line saying what the project is.>

<social badges>

<hr />

<tech badges>

<coverage graph, only when CI reports coverage>
```

The one-line description under the title is mandatory. The social badges, X then Fluxer, come before a literal `<hr />`; the project's tech badges follow it. [Badges](#deep-dive-badges) holds the patterns.

A platform shows its logo with `<picture>`: one `<source>` per `prefers-color-scheme`, and an `<img>` fallback. GitHub follows the viewer's theme. Link the transparent `960h` banners of `@a-novel-kit/ui-images` on ui-assets' `master`, never a tag or a commit, so a logo refresh reaches every README as soon as it merges. Set only the `<img>` width, scaled from the file to the display height: KIT's `960h` file is 1591 pixels wide, so 240 pixels high is `398`.

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="{files}/banner/960h/kit-banner.png" />
  <source media="(prefers-color-scheme: light)" srcset="{files}/banner/960h/kit-banner-light.png" />
  <img alt="KIT" src="{files}/banner/960h/kit-banner-light.png" width="398" />
</picture>
```

`{files}` stands for `https://raw.githubusercontent.com/a-novel-kit/ui-assets/master/packages/images/files`.

### The sections

The sections after the header follow the order a reader needs them: the expected path first, the reference after it, local development last.

| Repository kind  | Sections                                                                                      |
| ---------------- | --------------------------------------------------------------------------------------------- |
| Service          | `## Deploying` with `### Configuration`, `## Using the client packages`, `## Running locally` |
| Platform         | `## Deploying`, `## Operational endpoints`, `## Running locally`                              |
| Go or JS library | `## Installation`, then `## Sub-packages` (Go) or `## Packages` (JS)                          |
| Actions          | `## Using an action`, `## Action catalog`                                                     |
| CLI              | `## Install`, then its operational sections                                                   |

A repository with a duty no row covers adds a section of its own after its kind's sections, as infra's `## Operating production` and uikit's `## Browser support` do.

`## Contributing` closes every README with two links, the developer guide and the repository's `CONTRIBUTING.md`, and nothing else. A template repository, `service-template` or `platform-template`, opens with `## Using this template`, since its reader forks it.

- **Lead with the production path.** A service's `## Deploying` opens with one canonical compose block of the published images, a table of their roles, and this paragraph:

  > Deploy the images with any container orchestrator. The composition below shows which images to run, how they wire together, and the environment they expect.

  The single-command development compose waits in `## Running locally`.

- **Configuration sits inside Deploying.** Required variables stay visible in a table; optional groups, such as REST tuning or OpenTelemetry, fold under `<details>`. An `Images` column names every image that reads the variable, stacked with `<br/>` to keep the table narrow. Take the names from the service's configuration code and its release workflow, where an image name is often `<repo>/jobs/<name>`.
- **Show the canonical, table the variants.** Several deployment shapes get one block inline and a table or a `<details>` block for the rest. Two blocks that differ by one line are one block and a note.
- **Show the minimum call.** A client example installs, constructs, and runs one real operation. The full surface belongs to `pkg.go.dev`, the API reference or the editor's completion.
- **Catalog by purpose.** A package or action catalog gives each entry one row saying what it is for, never the symbols it exports.

## CONTRIBUTING

A `CONTRIBUTING.md` serves the people who change the repository. It opens with what the repository owns, whom it serves and through which surface, such as REST, gRPC, public or internal. A contributor who cannot tell what the repository does from that opening will not find it by scrolling. When you cannot answer those three questions yet, find the answers before you draft.

Then come the concepts particular to this repository: its architecture and layout, domain invariants, cryptographic flows, the configuration a contributor edits, scheduled jobs. Each subsection answers what would surprise a contributor here; a subsection without that answer is filler. A service adds `## Quick local interactions`, a few `curl` or `grpcurl` calls against the targets `a-novel run start` brings up.

An `a-novel` repository then copies `## Code license`, `## Contributor agreement` and `## Submitting changes` from [the organization's](https://github.com/a-novel/.github/blob/master/CONTRIBUTING.md). Every `CONTRIBUTING.md` ends with `## Questions?` and a link to the repository's issues.

Spend the words on this repository only:

- **Machine setup, generic commands and shared practices** live in this guide. Link them; a second copy drifts.
- **The anatomy every service shares** lives in [Inside a service](/architecture/services#inside-a-service-layers-and-contracts). Link the section a concept needs.
- **Install, deployment and client usage** live in the README. Link it.
- **Platform mechanics**, such as how GitHub Actions or pnpm workspaces work, live in their own documentation.

## Writing a guide

A guide walks a reader through a subject: a `CONTRIBUTING.md`, a page of this guide, a runbook. A README is a reference and keeps its fixed sections, but the rest of this section holds there too.

**Open with what the document is about.** Two to four sentences say what this area is and why it is shaped this way. Never open on a mechanism: "Every piece of work is a GitHub issue" drops the reader into machinery with no frame. Test the opening alone: a stranger should know what the page covers and why, and meet no implementation term without its reason.

**Give the whole picture first, then the detail.** Rules follow in the order a reader meets them while working, each in one sentence with its reason in one more. Introduce a concept before any rule that leans on it. Long procedures, edge cases, incident histories and trap catalogs come last, under headings a reader can skip, such as `## Deep dive: …`. Detail only some readers need gets its own section, opened by a line saying whom it serves. A concept with its own lifecycle or failure modes earns a section too, never an aside on a neighbor.

**Tell it in order.** A guide moves from what the reader will do, to how it works, to what to watch, to the edge cases. Real transitions carry the reader between them, and each sentence follows from the one before. A paragraph packing several ideas with the links left implicit reads as dense; make each link explicit, or split it. The trap is the appliance manual: "There is a wash cycle and a rinse cycle. Press start. If it beeps, open the door."

**Name headings after what the reader does.** "When the board needs you" teaches; "The big picture" announces your outline. A heading covers exactly its scope: a rule true at every level of a hierarchy lives under a heading for the whole hierarchy. Peer headings hold the same kind of thing. A section a reader scans earns subheadings; an argument read straight through does not.

**Show the flow.** A worked path teaches better than a list of definitions. When a sequence of states is the point, a small text diagram beats a paragraph and a screenshot: it diffs in review, follows the reader's theme, and keeps private data out of a public repository. A diagram is a claim, so its labels stay true. Give each idea one diagram, and delete an earlier diagram that a richer one covers.

**Lead with the rationale, then dose the examples.** A page explains what a thing is, why it exists and how to approach it. An example pins down what the prose leaves fuzzy, short and only where needed, and it must instantiate the rule it sits under. Never import an example from the conversation that produced the page: it helped the author, and reads as arbitrary later. Long specifics, such as exact commands and names, go to a table, a code block or the repository's own `CONTRIBUTING.md`.

**Carry one example through a series.** A do and don't series reuses one running example in every row, and each don't gives its reason. Use an analogy only for a genuinely hard concept.

**Anchor at three weights**: a heading, then bold lead-ins, then nothing. Over-anchoring costs the reader more than it gives. The deeper into a document, the more tables, while its opening stays prose.

**Vary sentence length**, and land the key point on a short sentence. A motif may echo a term but never replace it.

**Say plainly what applies to the reader.** Ask for the minimum that works, and put a stricter setup behind a link for the audience that needs it. Name a limit by its consequence: "native Windows gets the tools without the CLI's automated setup, so you run and manage them yourself". Open an option on the reader's condition: "If you would rather keep them apart, you can create dedicated accounts". When you ask for personal data, say what it is for, how it is stored, who reads it, and how to opt out.

## Keeping documentation true

A document that states a wrong fact is worse than one that says nothing. Before you describe any of these, open the source and confirm it:

- cryptographic primitives: algorithms, modes, key sizes;
- configuration names and shapes: environment variables, YAML keys;
- the API surface: RPC names, REST paths, status codes;
- lifecycle states;
- what a named thing is on its platform: a GitHub milestone groups issues, a label is not a status;
- file paths.

**Update the document in the change that changes the fact.** A doc describes the code at the same commit, never in a follow-up. Removing an environment variable from a README is a breaking change; say so in the pull request.

**Describe what exists today.** A process still taking shape is not a fact yet, and an option the platform offers but nobody uses is not part of the system. Name the condition of a conditional rule, or it reads as universal. Mark a workaround a current limitation forces as temporary, so someone revisits it when the limitation lifts. Leave out a product the docs are not ready to cover.

**Check third-party tools at their source.** A tool's current official documentation or code is the source. An issue report, a forum post or a search summary records what was once true. Check each surface you document, since a terminal app and its desktop app can differ.

**Edit in place.** Read the whole file, then change the section the change concerns. A section you do not recognize, such as an architecture note or a release call-out, is someone's deliberate content: keep it.

**Write versions only where a reader copies them.** A real tag, such as `@v1.0.3` or `:v2.3.1`, belongs in a `uses:`, compose or install block. In prose, write `@<tag>` or link the latest release. A compose block pins an explicit release, never `:latest`. Each release restamps those blocks through the repository's `prepublish:doc` script, as [package scripts](./package-scripts#scripts-ci-and-releases-call) describe.

**Link no work item.** Issues, Epics and pull requests close, get archived and move, so "see #46" rots. Write the rationale into the document. Commit messages and pull request descriptions may reference issues.

**Leave a visible marker for a missing value**, never a guess. A fake email or a `YOUR_TOKEN_HERE` reads as real content. An HTML comment stays hidden on GitHub and is easy to find:

```md
<!-- TODO(project-docs): <what is missing>, <where to get it> -->
```

```bash
grep -rn "TODO(project-docs)" .
```

**Publish nothing private.** A README is public once its repository is. Link no internal dashboard, and commit no secret. The Codecov graph token is the one exception, since it is public.

**Leave out what goes stale fast**, such as a live demo, screenshots or a roadmap section.

## Deep dive: badges

| Badge                    | Where                                                                |
| ------------------------ | -------------------------------------------------------------------- |
| X and Fluxer             | Every repository, before the `<hr />`                                |
| Go version               | A repository with a `go.mod`; the stack names `?filename=cli/go.mod` |
| File count and code size | Every repository                                                     |
| License                  | Every `a-novel` repository, right after code size                    |
| CI status                | Every repository, on its main workflow                               |
| Codecov and its sunburst | A repository whose CI calls `generic-actions/codecov`                |

Check coverage before you add the Codecov badge:

```bash
grep -rl generic-actions/codecov .github/workflows
```

The patterns, with <span v-pre>`{{repo-path}}`</span> as `<org>/<repo>` and <span v-pre>`{{main-workflow-file}}`</span> usually `main.yaml`:

```md
[![X (formerly Twitter) Follow](https://img.shields.io/twitter/follow/agorastoryverse)](https://twitter.com/agorastoryverse)
[![Fluxer](https://img.shields.io/badge/Fluxer-Agora-blue?logo=fluxer)](https://fluxer.gg/zrf7UIAg)

![GitHub go.mod Go version](https://img.shields.io/github/go-mod/go-version/{{repo-path}})
![GitHub repo file or directory count](https://img.shields.io/github/directory-file-count/{{repo-path}})
![GitHub code size in bytes](https://img.shields.io/github/languages/code-size/{{repo-path}})
[![License: RPL-1.5](https://img.shields.io/badge/license-RPL--1.5-blue)](LICENSE)

![GitHub Actions Workflow Status](https://img.shields.io/github/actions/workflow/status/{{repo-path}}/{{main-workflow-file}})
[![codecov](https://codecov.io/gh/{{repo-path}}/graph/badge.svg)](https://codecov.io/gh/{{repo-path}})

![Coverage graph](https://codecov.io/gh/{{repo-path}}/graphs/sunburst.svg)
```

A repository that needs a tokenized Codecov badge appends `?token=<graph token>` to both Codecov URLs. That graph token, from the repository's Codecov settings under **Badge**, only renders the graphs and is safe to commit. The upload token CI uses stays in the repository's secrets.

The license badge is static. GitHub identifies a license by comparing its text with the choosealicense.com list, which lacks RPL-1.5, so it reports every `a-novel` repository as "Other" and a dynamic badge would read `NOASSERTION`. The MIT-licensed `a-novel-kit` repositories show their license in GitHub's sidebar and carry no license badge.

## Deep dive: writing this guide

This guide is the VitePress site in the stack's `docs/`. Its top bar runs in the order a contributor works:

1. **Dependencies**, one page per tool, Fluxer first.
2. **a-novel CLI**, its install and setup.
3. **Working with AI**: setting up an agent, then working through one.
4. **Architecture**: the repository kinds and the anatomy of a service and a platform.
5. **How we work**: from idea to release, the board, git, pull requests, reviews and releases.
6. **Practices**: the conventions every repository of a kind follows.
7. **Runbooks**: the everyday work by hand, through the CLI.
8. **Sysadmins**: the admin setup and duties.

Working with AI comes before the runbooks because the workspace is optimized for agents. Agents stay a tool, not a requirement: never claim most work goes through them, and give each supported agent its own way to open the stack root, taken from that vendor's documentation for each surface it offers. Every page outside Working with AI addresses a person working by hand, and names an agent only to link a Working with AI page, as Git does for AI co-authors. `docs/.vitepress/config.ts` lists every page in the sidebar, so a new page needs its entry under its group.

### Two access levels

Everything outside **Sysadmins** is for contributors and theirs to do. The one thing the team grants, enrollment, lives on the [Fluxer page](/dependencies/fluxer) with what it brings. **Sysadmins** holds the admin side: stricter security requirements, extra tools and duties such as enrolling members. Write the contributor path without exceptions. A sysadmin difference gets at most a one-line note linking to the Sysadmins section that holds it, as the security key does. Maintainers get no section of their own: their access widens the contributor setup without changing it.

### Tool pages

A tool's page opens with its role in the team's work, never its current feature set, which goes stale and which the tool's own help shows. `## Install` opens with the version check and a link that skips to `## Configure`. Each step inside Configure that a reader may have done before opens with its own check.

### Prose on a page

- **State the step**: "Accept the community invite", not "Joining needs the browser or the app: open the invite and accept it".
- **Never describe the page's own structure**, such as "every page has an Install and a Configure section"; a reader sees it by opening one. A call to action names the reader's goal, "Start your contributor setup", not the route through the site.
- **Never repeat what the sidebar or another page already shows**, such as a table of pages or of their checks.
- **Let the code block show what a command does.** The prose adds only what it cannot, such as why or when.
- **Guide where the reader cannot guess**: where to look, whom to ask, what comes out of it. Name the exact menus and labels where a value hides, in bold and joined with →, as for a Fluxer user ID.

### Commands

- **Give a command for every step**, and say so when a step needs the browser or an app instead.
- **Set a block's inputs as variables on its first lines**, so the reader edits those and runs the rest as it is. Read a secret with `read -rs` or `Read-Host -MaskInput`, never as an argument, so it stays out of the terminal and the history. A procedure repeated per item sets its variables in a step of its own and ends by saying where to repeat from.
- **Give each step one action**: creating a key and registering it are two steps, each with its check.
- **Edit the shell profile at `$HOME/.$(basename "$SHELL")rc`**, which covers zsh and bash.
- **Write each command for zsh and bash at once.** zsh neither splits an unquoted `$VAR` into words nor passes an unmatched glob through: quote every expansion, list loop items literally or in an array, and quote an argument holding `[]`, `?` or `*`. Put a space before a `;`, `&` or `|` that follows a URL, since oh-my-zsh escapes it on paste.
- **Use the distribution's package** when its version meets the floor, checked on [Repology](https://repology.org); otherwise the vendor's channel, with one line saying why. pnpm is the exception: every system installs it with npm, unpinned, because a lagging distribution pnpm rewrites `pnpm-lock.yaml` as it switches to the pinned version.
- **Give a pinned version a Renovate manager** in the stack's `renovate.json`, as the nvm installer URL has.
- **Keep a code line near 78 characters** where the command allows. The content column shows no more, and a trailing comment past it hides behind a scroll. A long URL or command can stay, since the copy button takes the whole line.
- **Mark every code block with its language.**

### Tabs

`vitepress-plugin-tabs` remembers a reader's choice per key, across pages, by label. A label spelled differently breaks its group's sync, and a group lacking the stored label shows its first tab. Reuse these sets exactly:

| Key      | Labels                                          | Use                                       |
| -------- | ----------------------------------------------- | ----------------------------------------- |
| `os`     | `Linux`, `macOS`, `Windows`                     | Commands that differ per system           |
| `distro` | `Debian / Ubuntu`, `Fedora`, `openSUSE`, `Arch` | Inside `Linux`, when distributions differ |
| `shell`  | `Linux / macOS`, `Windows`                      | Commands that differ only by shell        |

A nested group's parent takes one more colon and one more equals sign:

```md
::::tabs key:os
=== Linux
:::tabs key:distro
== Fedora
...
:::
=== macOS
...
::::
```

Keep containers such as `::: tip` outside tab groups, since their closing `:::` can close a group instead. Duplicate a block across two tabs rather than merge their labels.

### Check a change

```bash
pnpm docs:dev     # serve the guide with live reload
pnpm docs:build   # fails on a dead internal link
```

CI's `build-docs` job runs the build on every branch, and `publish-docs` deploys `master`'s. Before you open the pull request, read every changed page top to bottom as a newcomer would. Each heading matches its section, each tip agrees with the step beside it, each pronoun points to something already shown, and each step a reader may have done opens with its check.
