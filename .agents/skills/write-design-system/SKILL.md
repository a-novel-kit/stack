---
name: write-design-system
description: >
  Implement or review uikit tokens, fonts, icons, themes, Storybook foundations, and shared UI
  components. Load for these changes; always pair with write-frontend, plus applicable Svelte/tests.
  Use plan-ui-design for material visual, interaction, component-family, or foundation decisions.
---

# Design-System Conventions

Load `write-frontend` first. For Svelte components load `write-svelte`; for every component story or
test load `write-frontend-tests`, which holds the Vitest screenshot rules for story comparisons. Load
`plan-ui-design` first when deciding what a flow, pattern, component family, or visual foundation
should be. Keep implementation-only maintenance here, and do not reopen settled product design without
evidence.

## Read first

| When you                                                              | Read                                                                                                                                                                                                                                                                                                      |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Decide whether a piece belongs in uikit, or which package owns it     | `kit/uikit/CONTRIBUTING.md#what-belongs-here`                                                                                                                                                                                                                                                             |
| Change an export, a token name, a prop or a custom property           | `kit/uikit/CONTRIBUTING.md#public-api`                                                                                                                                                                                                                                                                    |
| Add or change a token, a ramp, a gradient or a theme                  | `kit/uikit/packages/storybook-workbench/src/guidelines/DesignProcess.mdx#plan-foundations-as-relationships`, `kit/uikit/packages/tokens/README.md`                                                                                                                                                        |
| Change a font or another generated file                               | `kit/uikit/CONTRIBUTING.md#generated-files`, `kit/uikit/packages/fonts/README.md`                                                                                                                                                                                                                         |
| Write any visual value, in uikit or a platform                        | `kit/uikit/packages/storybook-workbench/src/foundations/Typography.mdx`, `kit/uikit/packages/storybook-workbench/src/foundations/Colors.mdx`, `kit/uikit/packages/storybook-workbench/src/foundations/Metrics.mdx`, `kit/uikit/packages/storybook-workbench/src/foundations/Motion.mdx`: one row per role |
| Decide how a surface, line, action or state looks                     | `kit/uikit/packages/storybook-workbench/src/guidelines/VisualDirection.mdx`, then the component's own page                                                                                                                                                                                                |
| Choose a badge or chip tone                                           | `kit/uikit/packages/storybook-workbench/src/foundations/Colors.mdx#labels`                                                                                                                                                                                                                                |
| Align buttons, icons and fields                                       | `kit/uikit/packages/storybook-workbench/src/guidelines/Forms.mdx#control-rows`, `kit/uikit/packages/storybook-workbench/src/foundations/Metrics.mdx#border-radius`                                                                                                                                        |
| Build a form, a field or its list                                     | `kit/uikit/packages/storybook-workbench/src/guidelines/Forms.mdx`                                                                                                                                                                                                                                         |
| Lay out sections, cards or a collection, or write interface copy      | `kit/uikit/packages/storybook-workbench/src/guidelines/ContentLayout.mdx`                                                                                                                                                                                                                                 |
| Design props, snippets or a controller                                | `kit/uikit/packages/storybook-workbench/src/guidelines/Composition.mdx`, `kit/uikit/CONTRIBUTING.md#component-contracts`                                                                                                                                                                                  |
| Meet the accessibility floor                                          | `kit/uikit/packages/storybook-workbench/src/guidelines/Accessibility.mdx`                                                                                                                                                                                                                                 |
| Report a failure or a state                                           | `kit/uikit/packages/storybook-workbench/src/feedback/Feedback.mdx#choose-the-message`, `kit/uikit/packages/storybook-workbench/src/feedback/Feedback.mdx#progress-and-placeholders`, `kit/uikit/packages/storybook-workbench/src/feedback/Feedback.mdx#usage`                                             |
| Fill the rail or a navigation list                                    | `kit/uikit/packages/storybook-workbench/src/navigation/Navigation.mdx#the-rail`                                                                                                                                                                                                                           |
| Use frost, blur, hover, borders, outlines, floating surfaces or wells | `kit/uikit/CONTRIBUTING.md#implementation-patterns`                                                                                                                                                                                                                                                       |
| Measure or fix contrast                                               | `kit/uikit/CONTRIBUTING.md#contrast`                                                                                                                                                                                                                                                                      |
| Write stories or a docs page                                          | `kit/uikit/CONTRIBUTING.md#writing-stories-and-docs`, `kit/uikit/packages/storybook-workbench/README.md#authoring-conventions`                                                                                                                                                                            |
| Sequence a change and run its gates                                   | `kit/uikit/CONTRIBUTING.md#working-on-a-component`, `kit/uikit/CONTRIBUTING.md#visual-changes`                                                                                                                                                                                                            |
| Run a refinement pass                                                 | `kit/uikit/CONTRIBUTING.md#refining-a-component`                                                                                                                                                                                                                                                          |
| Publish a package or verify a consumer fix                            | `kit/uikit/CONTRIBUTING.md#publishing`                                                                                                                                                                                                                                                                    |
| Review a design-system change                                         | `kit/uikit/CONTRIBUTING.md#review-checklist`                                                                                                                                                                                                                                                              |
| Change a brand image                                                  | `kit/ui-assets/CONTRIBUTING.md`, `kit/ui-assets/packages/images/README.md`                                                                                                                                                                                                                                |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Rendered-UI hard gate

Start the dark-default Storybook with `BROWSER=none` and `--no-open`, so no external browser tab opens. Wait for
readiness, inspect the exact changed story or docs route in the integrated browser, and keep the server running for
the operator's review unless they ask to stop it. Repeat its freshly verified Markdown link inline in every status or
final handoff, re-resolving it even when an earlier response gave it, with screenshots of the changed screens sent in
the conversation. A screenshot or placeholder never substitutes for the live link.

Inspect combined and transient states yourself in the rendered canvas and run the accessibility panel for every
changed story; never infer a state from selectors or an isolated snapshot.

## Package boundaries

What knows the product stays in its application, as `kit/uikit/CONTRIBUTING.md#what-belongs-here` rules. A Narrative Engine plugin is such an application: it bundles its own uikit and tokens, as `write-plugin` describes.

## Agent-only notes

- Load `choose-dependency` before adding any runtime library.
- Before committing under ui-assets' `packages/images/raw/`, follow [Git LFS](../../../docs/process/git.md#git-lfs).
- Every ui-assets tag republishes `@a-novel-kit/ui-images`, about 6 MB, so each added size or variant ships in every
  release. Weigh that with the developer before adding one.
