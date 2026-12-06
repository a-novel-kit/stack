---
name: document-code
description: >
  Write or review source comments, doc comments, package docs, and prose craft. Load before
  documenting any source/config element, including a single function; supports all languages.
---

# Code Documentation Skill

This skill routes the writing and review of comments in source and configuration files, and the
prose craft every surface shares. The code-comments and writing practice pages hold the rules; this
skill holds how an agent applies them.

## Read first

| When you                                                         | Read                                                                                                                   |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Decide whether a comment belongs at all                          | [What deserves a comment](../../../docs/practices/code-comments.md#what-deserves-a-comment)                            |
| Place a doc on a type, field, value or method                    | [Document each element where it is](../../../docs/practices/code-comments.md#document-each-element-where-it-is)        |
| Document exported symbols, structs or a package                  | [What to document first](../../../docs/practices/code-comments.md#what-to-document-first)                              |
| Document a script or a `main` package                            | [Scripts and entry points](../../../docs/practices/code-comments.md#scripts-and-entry-points)                          |
| Introduce a domain concept, an encoded value or a trust boundary | [Explain the domain once](../../../docs/practices/code-comments.md#explain-the-domain-once)                            |
| Remove history, plans or links from a comment                    | [Describe the code as it is](../../../docs/practices/code-comments.md#describe-the-code-as-it-is)                      |
| Follow a language's conventions                                  | [By language](../../../docs/practices/code-comments.md#by-language)                                                    |
| Finish or review any comment                                     | [Keeping comments true](../../../docs/practices/code-comments.md#keeping-comments-true)                                |
| Sweep the comments of a repository                               | [Deep dive: sweeping existing comments](../../../docs/practices/code-comments.md#deep-dive-sweeping-existing-comments) |
| Write any sentence                                               | [Writing](../../../docs/practices/writing.md)                                                                          |

Read the linked sections before acting; this skill holds only the agent-specific process.

A `.proto` file follows `write-proto` for its comment style and placement, and `openapi.yaml`
follows `write-openapi` for every structural decision. Both still take their prose from the pages
above.

## Prose economy

The [Writing](../../../docs/practices/writing.md) page governs every prose surface: doc comments,
package docs, project documents, pull request descriptions and planning issues. Read it before you
write prose on any of them, including surfaces this skill does not otherwise own.

## Process

1. Read each file fully before writing anything.
2. For a package doc, read the adjacent packages to place it in its layer. When its architectural
   role stays unclear, ask the developer before writing: a wrong package doc is worse than none.
3. Find the gaps: exported symbols without a doc, comments the code contradicts, a missing package
   doc. Then write or fix them, within the scope the developer asked for.
4. Re-read the result against the code and the rest of the file.

## Sweeping a codebase

Measure the tree, not your diff, and re-scan it whenever the rules tighten. A `grep -r` over a
sibling checkout reports whatever branch that checkout is parked on: confirm its branch, or search
your own worktree.

Locate candidates with mechanical proxies, then read each block they bring into view:

- the words `would`, `rather than` and `, not `;
- a comment sentence over 32 words, or with four or more commas and semicolons.

Change narrative, aggregate blocks and comments that contradict the code match none of them, so
reading, never the search, classifies a finding.
