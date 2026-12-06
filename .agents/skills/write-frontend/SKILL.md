---
name: write-frontend
description: >
  Apply browser conventions to HTML, CSS, TypeScript, platform apps, uikit, Storybook, and browser
  libraries. Load for browser work; add framework, architecture, and test skills as needed.
---

# Frontend Conventions (common)

This base layer applies to every browser-facing change: it routes the agent to the human rules and
holds the rendered-UI review contract the agent owes the developer.

## Read first

| When you                                                      | Read                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Decide where browser code lives (platform, uikit, nodelib)    | [Where browser code lives](../../../docs/practices/frontend.md#where-browser-code-lives)                                                                                                                                                                                  |
| Resolve conflicting guidance or record a decision             | [How to decide](../../../docs/practices/frontend.md#how-to-decide)                                                                                                                                                                                                        |
| Use a browser feature, a prefix or a polyfill                 | [Browser baseline](../../../docs/practices/frontend.md#browser-baseline)                                                                                                                                                                                                  |
| Add, replace or import a package                              | [Dependencies](../../../docs/practices/frontend.md#dependencies)                                                                                                                                                                                                          |
| Write TypeScript                                              | [TypeScript](../../../docs/practices/frontend.md#typescript)                                                                                                                                                                                                              |
| Name files, types, props and callbacks                        | [Naming and files](../../../docs/practices/frontend.md#naming-and-files)                                                                                                                                                                                                  |
| Split a component from its controller                         | [Components and controllers](../../../docs/practices/frontend.md#components-and-controllers)                                                                                                                                                                              |
| Write markup, ARIA, focus or interaction                      | [HTML and interaction](../../../docs/practices/frontend.md#html-and-interaction)                                                                                                                                                                                          |
| Write CSS, responsive layout or action groups                 | [CSS and layout](../../../docs/practices/frontend.md#css-and-layout)                                                                                                                                                                                                      |
| Own state, async work or the server/browser boundary          | [State and data](../../../docs/practices/frontend.md#state-and-data)                                                                                                                                                                                                      |
| Handle secrets, untrusted content, URLs, CSP or third parties | [Security and privacy](../../../docs/practices/frontend.md#security-and-privacy)                                                                                                                                                                                          |
| Optimize, lazy-load or retry                                  | [Performance](../../../docs/practices/frontend.md#performance) and [JavaScript performance traps](../../../docs/practices/frontend.md#deep-dive-javascript-performance-traps), after [Keep simple code fast](../../../docs/practices/simplicity.md#keep-simple-code-fast) |
| Run the gates, the production build or Storybook              | [Before you push](../../../docs/practices/frontend.md#before-you-push)                                                                                                                                                                                                    |
| Review a change                                               | [Review checklist](../../../docs/practices/frontend.md#review-checklist)                                                                                                                                                                                                  |
| Look up a standard                                            | [References](../../../docs/practices/frontend.md#references)                                                                                                                                                                                                              |
| Pick a token for a value                                      | `kit/uikit/packages/storybook-workbench/src/foundations/`: `Colors.mdx`, `Metrics.mdx`, `Typography.mdx`, `Motion.mdx`                                                                                                                                                    |
| Write copy: register, accessible names, French typography     | `kit/uikit/packages/storybook-workbench/src/guidelines/ContentLayout.mdx`, then [Writing copy](../../../docs/architecture/platforms.md#writing-copy)                                                                                                                      |
| Meet the accessibility checks                                 | `kit/uikit/packages/storybook-workbench/src/guidelines/Accessibility.mdx`                                                                                                                                                                                                 |

Read the linked sections before acting; this skill holds only the agent-specific process.

Read the target file, its nearest siblings, the package manifest, TypeScript config, lint config and
public exports before editing.

## Load the companion skills

- [develop-feature](../develop-feature/SKILL.md) for local drafting, developer discussion,
  publication timing, test completion and final cleanup. Run the affected app locally during a
  draft, as well as Storybook, for rendered review; a component library can use its workbench.
  Explain the flow, expected states, provisional behavior and boundaries in language the developer
  can assess.
- `write-platform` for a terminal application shell and product policy, `write-design-system` for
  uikit visual contracts and reusable UI, `write-plugin` for a Narrative Engine plugin.
- `write-svelte` for Svelte files, `write-frontend-tests` for tests or stories, `write-js-package`
  for a service REST client under `pkg/js`.
- `choose-dependency` before adding, replacing or evaluating a package.
- `plan-ui-design` before deciding a new or materially changed flow, interaction pattern,
  information hierarchy, component family or visual language. This skill owns implementation
  quality; `plan-ui-design` owns the human-facing contract that implementation must preserve.
- `use-a-novel-cli` whenever running test or build commands.

## Validation by stage

During drafting and issue review, run the app, inspect changed stories, and use focused checks. Add
only tests needed to validate the draft. After issue scope approval, complete relevant coverage with
`write-frontend-tests`, including affected Playwright journeys and screenshot comparisons. Perform
the final cleanup and rerun affected checks before marking ready. Use the repository scripts
[Before you push](../../../docs/practices/frontend.md#before-you-push) lists; do not invent parallel
commands.

## Live UI review: mandatory handoff

**Rendered-UI hard gate:** treat Storybook as a mandatory review surface for every change that
affects rendered UI. Do not declare UI work complete from source inspection, unit tests,
screenshots, or a static build alone.

The handoff contract is non-negotiable:

1. Add or update the smallest story or docs page that renders the changed UI and its meaningful
   states. If the repository has no usable Storybook, establish it within the agreed scope or report
   the missing review surface as a blocker.
2. Start the repository's Storybook command with `BROWSER=none` and `--no-open`. The process must
   not launch an external browser tab and must stay live for the operator unless they ask to stop it.
3. Wait for readiness, discover the actual listening URL and port, and verify that the exact changed
   story or docs route responds from where the developer opens it. Behind WSL or another VM
   boundary, bind IPv4 as [Before you push](../../../docs/practices/frontend.md#before-you-push)
   shows.
4. Open that route in the integrated browser and inspect it. Prefer it over the Storybook root when
   handing off a specific component.
5. Keep localhost and other local-only Storybook links out of GitHub PR descriptions. They are
   session-scoped review surfaces, not durable PR metadata.
6. In each draft or final handoff of rendered UI, include direct app and Storybook routes as
   applicable, with steps to try, expected results, and limits. Include PR and issue links once they
   exist; creating them is not a prerequisite to local review. Provide at least one direct
   Storybook link. Use a clickable inline link such as
   `[Button | Storybook](http://127.0.0.1:6006/?path=/docs/button--docs)`, substituting the actual
   live URL and route. Repeat it in any later report that hands completed UI work back; an earlier
   report does not satisfy the current handoff.
7. Send screenshots of every new or changed screen and state in the conversation, with the host's
   file-sharing tool, at the reviewed viewports and in each supported locale. The developer may be
   unable to reach the local server, from another device or across a VM's network boundary, so the
   screenshots are their first look. Send them again when the screens change.
8. Re-resolve every linked route immediately before sending the completion report. If the server
   stopped or changed, restart it and verify the new link before reporting completion.

Screenshots accompany the live link; a screenshot, placeholder such as "visual preview," stale URL,
or instruction to find an earlier link does not replace it.

## Completion

Walk the [review checklist](../../../docs/practices/frontend.md#review-checklist), then confirm that
Storybook is running, the changed UI was inspected there, and a freshly verified direct local link
is in the completion report beside the PR and task or issue links, never in the PR body.
