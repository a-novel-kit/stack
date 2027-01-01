---
name: plan-ui-design
description: >
  Plan or review material UI flows, interactions, content, visual direction, component families,
  and foundations. Establish a rendered design contract before publication and final tests.
---

# Plan UI Design

Load [develop-feature](../develop-feature/SKILL.md). Turn the product need into an interaction and
visual contract through a local working draft and discussion. Act as UX and technical lead: propose
improvements, explain boundaries at the developer's level, and preserve unresolved specialist
decisions for the relevant issue. Keep the workflow proportional to the changed flow or component;
the design contract can evolve alongside draft code.

## Read first

| When you                                            | Read                                                                                                                                                                                                                                              |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Adapt an existing screen or choose a page pattern   | `kit/uikit/packages/storybook-workbench/src/guidelines/DesignProcess.mdx#start-with-the-defaults`, `kit/uikit/packages/storybook-workbench/src/guidelines/ContentLayout.mdx#page-anatomy`                                                         |
| Plan a searchable collection, its rows and actions  | `kit/uikit/packages/storybook-workbench/src/guidelines/ContentLayout.mdx#collections`                                                                                                                                                             |
| Add identity, progress or recognition               | `kit/uikit/packages/storybook-workbench/src/guidelines/VisualDirection.mdx#where-to-add-character`                                                                                                                                                |
| Design error messages, focus or recovery            | `kit/uikit/packages/storybook-workbench/src/feedback/Feedback.mdx#choose-the-message`                                                                                                                                                             |
| Weigh conflicting constraints or choose a source    | `kit/uikit/packages/storybook-workbench/src/guidelines/DesignProcess.mdx#how-to-decide`                                                                                                                                                           |
| Frame the job, its evidence and assumptions         | `kit/uikit/packages/storybook-workbench/src/guidelines/DesignProcess.mdx#frame-the-job`                                                                                                                                                           |
| Study screenshots or admired products               | `kit/uikit/packages/storybook-workbench/src/guidelines/DesignProcess.mdx#study-references`                                                                                                                                                        |
| Map the task, its states and its recovery           | `kit/uikit/packages/storybook-workbench/src/guidelines/DesignProcess.mdx#map-the-task`                                                                                                                                                            |
| Decide whether a new shared pattern is earned       | `kit/uikit/packages/storybook-workbench/src/guidelines/DesignProcess.mdx#reuse-first`                                                                                                                                                             |
| Set or test a visual direction                      | `kit/uikit/packages/storybook-workbench/src/guidelines/DesignProcess.mdx#set-a-visual-thesis`, `kit/uikit/packages/storybook-workbench/src/guidelines/VisualDirection.mdx`                                                                        |
| Plan color, type, space, shape, elevation or motion | `kit/uikit/packages/storybook-workbench/src/guidelines/DesignProcess.mdx#plan-foundations-as-relationships`                                                                                                                                       |
| Write a component or pattern contract               | `kit/uikit/packages/storybook-workbench/src/guidelines/DesignProcess.mdx#write-the-component-contract`                                                                                                                                            |
| Review the rendered result                          | `kit/uikit/packages/storybook-workbench/src/guidelines/DesignProcess.mdx#review-the-render`                                                                                                                                                       |
| Record the contract                                 | `kit/uikit/packages/storybook-workbench/src/guidelines/DesignProcess.mdx#the-design-contract`                                                                                                                                                     |
| Check the design before handoff                     | `kit/uikit/packages/storybook-workbench/src/guidelines/DesignProcess.mdx#review-checklist`                                                                                                                                                        |
| Word a flow, order a list, plan a form              | `kit/uikit/packages/storybook-workbench/src/guidelines/ContentLayout.mdx#interface-copy`, `kit/uikit/packages/storybook-workbench/src/guidelines/ContentLayout.mdx#list-order`, `kit/uikit/packages/storybook-workbench/src/guidelines/Forms.mdx` |
| Look up a standard or a design-system precedent     | `kit/uikit/packages/storybook-workbench/src/guidelines/DesignProcess.mdx#further-reading`                                                                                                                                                         |

Read the linked sections before acting; this skill holds only the agent-specific process. Prefer current primary
sources over remembered advice. Read [references/sources.md](references/sources.md) before adopting a practice from
an external agent-design skill or guideline.

## Position in the workflow

- Let `plan-feature` own technical architecture, cross-repository scope, and the planning issue.
- Own user intent, task flow, information hierarchy, interaction behavior, content, visual language,
  component need, and validation evidence here.
- Build and refine the local contract with `write-frontend`; add `write-design-system` for
  foundations or reusable components, `write-svelte` for Svelte, and `write-frontend-tests` for
  stories and tests. Complete broad automated coverage after issue scope approval.

## Render and hand off

Start Storybook with `BROWSER=none` and `--no-open`, and keep it live for review. Inspect the exact route in the
integrated browser, both the Storybook manager and docs chrome and the preview canvas, at narrow and wide widths.
Include the freshly verified inline Storybook link in every UI status and final handoff.

## Where the contract lives

Keep the draft contract in the local handoff and Storybook while iterating. After direction agreement, capture it in
the planning issue with `plan-feature`, in the design contract's form; keep specialist decisions the developer cannot
resolve open in issue discussions.

## Completion gate

- The design review checklist passes.
- Storybook renders the contract, remains live, and is linked in the handoff.
