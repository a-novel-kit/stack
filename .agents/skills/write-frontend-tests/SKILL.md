---
name: write-frontend-tests
description: >
  Test frontend behavior and change tests, stories, fixtures, mocks, or test configuration. Load
  when behavior needs coverage; always pair with write-frontend.
---

# Frontend Test Conventions

This skill routes frontend test work to the human rules and holds the agent's timing for tests.
Load `write-frontend`, plus `write-svelte` for Svelte targets, `write-design-system` for uikit, and
`write-plugin` for a Narrative Engine plugin and its test host.

## Read first

| When you                                                              | Read                                                                                                                                                                                              |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Start any frontend test                                               | the [Frontend tests](../../../docs/practices/frontend-tests.md) introduction                                                                                                                      |
| Pick unit, component, story or browser test                           | [Choose the layer](../../../docs/practices/frontend-tests.md#choose-the-layer)                                                                                                                    |
| Write queries, interactions, assertions and test names                | [Test as a user](../../../docs/practices/frontend-tests.md#test-as-a-user)                                                                                                                        |
| Decide which states to cover                                          | [Behavior matrix](../../../docs/practices/frontend-tests.md#behavior-matrix)                                                                                                                      |
| Stub fetch, timers or globals                                         | [Isolation and doubles](../../../docs/practices/frontend-tests.md#isolation-and-doubles)                                                                                                          |
| Write stories, docs pages, contrast or accessibility checks           | [Stories](../../../docs/practices/frontend-tests.md#stories)                                                                                                                                      |
| Write a Playwright journey                                            | [End-to-end journeys](../../../docs/practices/frontend-tests.md#end-to-end-journeys)                                                                                                              |
| Wire a compose stack: outages, other platforms, tokens, Mailpit       | [End-to-end stacks](../../../docs/practices/frontend-tests.md#end-to-end-stacks)                                                                                                                  |
| Change a platform's shell or an accessible name another platform uses | [End-to-end journeys](../../../docs/architecture/platforms.md#end-to-end-journeys) on the platforms page                                                                                          |
| Capture or review screenshots, Playwright or Vitest                   | [Screenshot comparisons](../../../docs/practices/frontend-tests.md#screenshot-comparisons), then the repository's `CONTRIBUTING.md`, as `app/platform-template/CONTRIBUTING.md#screenshot-review` |
| Subscribe a repository to Drive references, or recover a frozen one   | [Visual tests](../../../docs/sysadmins/visual-tests.md)                                                                                                                                           |
| Judge coverage and completion                                         | [Coverage](../../../docs/practices/frontend-tests.md#coverage)                                                                                                                                    |
| Hit a Vitest or Svelte configuration failure                          | [Vitest and Svelte traps](../../../docs/practices/frontend-tests.md#deep-dive-vitest-and-svelte-traps)                                                                                            |

Read the linked sections before acting; this skill holds only the agent-specific process.

Read the production behavior, neighboring tests, and the official documentation for the installed
testing tools before writing a test.

## Timing

Follow [develop-feature](../develop-feature/SKILL.md). Early stories make a draft reviewable; early
tests should only resolve uncertainty, reproduce a defect, or protect a risky invariant. Complete
the behavior matrix and full relevant regression suite after issue scope is approved. These
conventions govern the quality of any test written at either stage, without requiring exhaustive
coverage during exploration.

During stage 3 of `develop-feature`, create or update all affected Playwright tests for client-side
work, cover the changed journeys and browser contracts, then run the relevant browser suite. When a
harness is missing, include the smallest suitable Playwright setup in the agreed scope, following
`choose-dependency`. Do not silently defer required browser validation.

Before a repository first compares its screenshots against Drive reference batches, or when master's
`test-browser` keeps failing on screenshot changes merged pull requests already approved, read
[Visual tests](../../../docs/sysadmins/visual-tests.md). Most of its steps need ops, the Workspace
owner or core: check each with [check-access](../check-access/SKILL.md) before its step, and hand
the steps the developer cannot run to their holder.

Run focused checks during iteration. After scope approval, complete meaningful coverage and run the
applicable suites; after cleanup, rerun checks affected by the final edits. Load `use-a-novel-cli`
to run them.
