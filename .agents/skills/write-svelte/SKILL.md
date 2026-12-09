---
name: write-svelte
description: >
  Create, edit, review, or debug Svelte 5 components, .svelte.ts modules, SvelteKit routes, loads,
  actions, hooks, package exports, or compiler configuration. Always load write-frontend;
  add write-frontend-tests for tests/stories and write-design-system for uikit.
---

# Svelte Conventions

This skill routes Svelte and SvelteKit work to the human rules.

## Read first

| When you                                                       | Read                                                                                     |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Pick an API or a Svelte version's idiom                        | the [Svelte](../../../docs/practices/svelte.md) introduction                             |
| Shape a component: responsibility, context, snippets, layouts  | [Components](../../../docs/practices/svelte.md#components)                               |
| Use runes, effects, getters, callbacks or snippets             | [Reactivity](../../../docs/practices/svelte.md#reactivity)                               |
| Write templates: warnings, `{@html}`, IDs, keyed blocks, focus | [Markup](../../../docs/practices/svelte.md#markup)                                       |
| Guard browser APIs, hydration, teardown or DOM integration     | [Lifecycle](../../../docs/practices/svelte.md#lifecycle)                                 |
| Style a component                                              | [Styling](../../../docs/practices/svelte.md#styling)                                     |
| Write routes, loads, actions, redirects, errors or endpoints   | [SvelteKit](../../../docs/practices/svelte.md#sveltekit)                                 |
| Use `params`, `redirect()` or `error()` on SvelteKit 3         | [SvelteKit 3 changes](../../../docs/practices/svelte.md#deep-dive-sveltekit-3-changes)   |
| Publish a Svelte package                                       | [Published Svelte packages](../../../docs/practices/svelte.md#published-svelte-packages) |
| Validate the change                                            | [Before you push](../../../docs/practices/svelte.md#before-you-push)                     |

Read the linked sections before acting; this skill holds only the agent-specific process.

Load `write-frontend` first. Read the installed Svelte and SvelteKit versions, compiler
configuration, nearby components, and the official documentation for the installed major version
before choosing an API. Load `write-frontend-tests` for tests or stories, `write-design-system` for
uikit components or tokens, `write-platform` for a platform's routes and wiring, and `write-plugin`
for a Narrative Engine plugin, which mounts in a host's shadow root. Load `use-a-novel-cli` to run
the tests and builds.
