---
name: write-platform
description: >
  Create, edit, review, or debug SvelteKit platform apps: routes, sessions, state, localization,
  app composition, health, and CI. Always load write-frontend; add Svelte and test skills as
  needed.
---

# Platform Application Conventions

This skill is the platform counterpart to `write-go-service`: `write-frontend` owns universal web
rules, `write-svelte` owns framework mechanics, `write-frontend-tests` owns tests and stories, and
this skill routes the terminal application's architecture to its human page.

## Read first

| When you                                                             | Read                                                                                                                                                                                                             |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Decide what a platform owns, or release a reusable piece in the kit  | [What a platform owns](../../../docs/architecture/platforms.md#what-a-platform-owns)                                                                                                                             |
| Choose server or browser for a behavior, SSR, the origin, env vars   | [Rendering](../../../docs/architecture/platforms.md#rendering)                                                                                                                                                   |
| Place a file, name a test, or import across directories              | [Where code goes](../../../docs/architecture/platforms.md#where-code-goes)                                                                                                                                       |
| Build a screen, its controller, stories and wiring                   | [Building a screen](../../../docs/architecture/platforms.md#building-a-screen)                                                                                                                                   |
| Lay out a screen, a form or its feedback                             | [Screen layout](../../../docs/architecture/platforms.md#screen-layout), then `kit/uikit/packages/storybook-workbench/src/guidelines/VisualDirection.mdx`, `Forms.mdx` and `ContentLayout.mdx#page-anatomy` there |
| Pick a token for a value in the app's CSS                            | `kit/uikit/packages/storybook-workbench/src/foundations/`: `Colors.mdx`, `Metrics.mdx`, `Typography.mdx`, `Motion.mdx`                                                                                           |
| Change the root layout, shell, canvas or icons                       | [Root layout](../../../docs/architecture/platforms.md#root-layout)                                                                                                                                               |
| Store state: URL, cookies, local storage, IndexedDB, session         | [State ownership](../../../docs/architecture/platforms.md#state-ownership) and [the browser database](../../../docs/architecture/platforms.md#deep-dive-the-browser-database)                                    |
| Build a form on a stored value, retry a failed read, handle downtime | [Forms and failed reads](../../../docs/architecture/platforms.md#forms-and-failed-reads)                                                                                                                         |
| Touch sessions, service calls, headers, email links or logout        | [Sessions and server policy](../../../docs/architecture/platforms.md#sessions-and-server-policy)                                                                                                                 |
| Touch sign-in, the client registry or protected pages                | [Signing in through the account platform](../../../docs/architecture/platforms.md#signing-in-through-the-account-platform)                                                                                       |
| Touch account creation or password fields                            | [Account rulings](../../../docs/architecture/platforms.md#account-rulings)                                                                                                                                       |
| Trace the server, add browser telemetry or consent                   | [Telemetry and consent](../../../docs/architecture/platforms.md#telemetry-and-consent)                                                                                                                           |
| Change a route, form action or service call (Grafana coverage)       | `app/infra/docs/grafana.md`                                                                                                                                                                                      |
| Write copy, catalogs or translations                                 | [Localization](../../../docs/architecture/platforms.md#localization), with the register in `kit/uikit/packages/storybook-workbench/src/guidelines/ContentLayout.mdx`                                             |
| Change the Dockerfile, the image or the probes                       | [Container and health](../../../docs/architecture/platforms.md#container-and-health)                                                                                                                             |
| Run or add tests, journeys or screenshots                            | [Testing](../../../docs/architecture/platforms.md#testing), then the platform's `CONTRIBUTING.md`                                                                                                                |
| Change CI or Storybook publication                                   | [CI and publication](../../../docs/architecture/platforms.md#ci-and-publication)                                                                                                                                 |
| Review a platform change                                             | [Review checklist](../../../docs/architecture/platforms.md#review-checklist)                                                                                                                                     |
| Work on one platform's own routes and rules                          | that platform's `CONTRIBUTING.md`, as `app/platform-account/CONTRIBUTING.md`                                                                                                                                     |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Load the companion skills

Load [develop-feature](../develop-feature/SKILL.md) for stage timing: run a local app and Storybook
draft, agree on direction, review issues and PRs, complete approved-scope coverage, and tighten the
result. Full state and test matrices are completion gates, not prerequisites to exploring a draft.

Load `plan-ui-design` before choosing a visual direction or interaction language. Load
`choose-dependency` before adding a package, `write-dockerfiles` before changing the root
`Dockerfile`, `write-github-actions` before changing CI, `write-infra` before changing Grafana
coverage, and `write-project-docs` before changing root project documentation. Use
`plan-client-server-boundary` when a platform composes or changes a backend capability. A Narrative
Engine plugin is not a platform: `write-plugin` covers it, and what a host owns beside it.

When a missing piece is reusable, release it from its kit repository first, then dispatch the
platform's Renovate rather than pinning the release by hand, as
[When a piece is reusable](../../../docs/architecture/platforms.md#when-a-piece-is-reusable)
describes. A change that sets or changes a convention in a platform opens the matching
`platform-template` pull request alongside it.

## Storybook-first delivery

Follow [Storybook first](../../../docs/architecture/platforms.md#storybook-first). At its third step,
start Storybook with `BROWSER=none` and `--no-open`, inspect the exact stories in the integrated
browser at narrow and wide viewports, and keep the verified link for the handoff, as
`write-frontend`'s live UI review requires.

## Completion

- Walk the [review checklist](../../../docs/architecture/platforms.md#review-checklist).
- `pnpm lint`, `a-novel test --type=pnpm -y` and `a-novel build --type=pnpm -y` pass, run through
  `use-a-novel-cli`.
- All affected Playwright journeys and screenshot comparisons ran and were reviewed per
  `write-frontend-tests`, and required end-to-end coverage is complete.
- Final cleanup follows `prefer-small-solutions`, with affected checks rerun.
- The live app and Storybook routes, developer review steps, and verification limits appear in the
  handoff.
