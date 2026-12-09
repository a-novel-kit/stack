---
name: write-project-docs
description: >
  Create or update a repository's README.md and CONTRIBUTING.md, the organizations' .github
  documents such as SECURITY.md, and the developer guide site. Route by document and edit scope;
  source comments use document-code; excludes the code of conduct's text, apart from its
  enforcement contact.
---

# Project Docs

This skill routes the work on a repository's `README.md` and `CONTRIBUTING.md`, the organizations'
`.github` documents, and the pages of the developer guide in the stack's `docs/`. The documentation
practice page holds what goes where and how each document is written; this skill holds how an agent
applies it.

## Read first

| When you                                                 | Read                                                                                                                                                                                                                                                                          |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Decide which document or repository owns a fact          | [Where each document lives](../../../docs/practices/documentation.md#where-each-document-lives)                                                                                                                                                                               |
| Change the security contact                              | [Where each document lives](../../../docs/practices/documentation.md#where-each-document-lives): `app/.github/SECURITY.md` and `kit/.github/SECURITY.md` change together, with the enforcement contact line of both `CODE_OF_CONDUCT.md` copies                               |
| Write or edit a README                                   | [README](../../../docs/practices/documentation.md#readme), [Readers and their questions](../../../docs/practices/documentation.md#readers-and-their-questions), [Keeping documentation true](../../../docs/practices/documentation.md#keeping-documentation-true)             |
| Add or check badges or a logo                            | [Deep dive: badges](../../../docs/practices/documentation.md#deep-dive-badges), [The header](../../../docs/practices/documentation.md#the-header)                                                                                                                             |
| Write or edit a CONTRIBUTING.md                          | [CONTRIBUTING](../../../docs/practices/documentation.md#contributing), [Readers and their questions](../../../docs/practices/documentation.md#readers-and-their-questions), [Keeping documentation true](../../../docs/practices/documentation.md#keeping-documentation-true) |
| Shape a guide, a CONTRIBUTING section or a runbook       | [Writing a guide](../../../docs/practices/documentation.md#writing-a-guide)                                                                                                                                                                                                   |
| Change a fact, or meet a value you cannot find           | [Keeping documentation true](../../../docs/practices/documentation.md#keeping-documentation-true)                                                                                                                                                                             |
| Edit a page of the developer guide                       | [Deep dive: writing this guide](../../../docs/practices/documentation.md#deep-dive-writing-this-guide)                                                                                                                                                                        |
| Write any sentence, on any surface                       | [Writing](../../../docs/practices/writing.md)                                                                                                                                                                                                                                 |
| Name the entity: A-Novel or Agora                        | [A-Novel and Agora](../../../docs/architecture/index.md#a-novel-and-agora)                                                                                                                                                                                                    |
| Point a CONTRIBUTING at the anatomy every service shares | [Inside a service](../../../docs/architecture/services.md#inside-a-service-layers-and-contracts)                                                                                                                                                                              |
| Document UI or UX rules                                  | `kit/uikit/CONTRIBUTING.md`                                                                                                                                                                                                                                                   |

Read the linked sections before acting; this skill holds only the agent-specific process. Comments
inside source files belong to `document-code`.

## Update in place

Most requests change an existing file.

1. Read the whole file, then verify every fact you will touch against the code at the same commit.
2. Edit only the section the request concerns, one logical edit per call. Leave unrelated sections
   alone, even when they could read better.
3. Use `Edit` with `replace_all` only after checking that the old string is unique to what changes,
   such as an environment variable's old name; otherwise edit each occurrence.
4. Keep content you do not recognize. Even under a request to rewrite the file, show the developer
   any section that looks deliberate, such as an architecture note or a release call-out, before
   dropping it.

## Create a missing file

Copy the shape of the reference implementation the README section names, or a current
`CONTRIBUTING.md` of the same repository kind, then fill each section from the code. Never create a
per-repository `SECURITY.md` or `CODE_OF_CONDUCT.md`: the organization's cover every repository.

Some inputs live nowhere in the code, such as the project's display name or a tokenized Codecov
badge. Ask the developer for all of them in one message, and reuse what the session already settled.
A value still unknown gets the `TODO(project-docs)` marker, never a guess.

Add no live demo, screenshots or roadmap section unless the developer asks for one.

## Check the result

For a change under the stack's `docs/`, run `pnpm docs:build` from the stack root, then read every
changed page as the guide's check describes. A page outside `docs/ai/` names an agent only to link a
`docs/ai/` page, as the documentation page's guide shape says.
