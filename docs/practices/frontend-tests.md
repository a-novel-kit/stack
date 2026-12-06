# Frontend tests

This page is about testing browser code, from a pure function to a journey across pages in a real browser. A good test proves what a user sees and does, at the smallest layer that can prove it, and stays quiet when the code changes without changing behavior.

Read the code's behavior and its neighboring tests before writing a test, along with the official documentation of the installed test tools. Keep existing tests unless the behavior they specify was removed on purpose. While a change is a draft, write only the tests that pin a bug, a risky invariant or a design question. Once the issue's scope is approved, complete the regression suite, as [from idea to release](/process/) describes.

## Choose the layer

Use the smallest layer that proves the user-visible contract:

| Layer                  | Proves                                                                                             | Tool                            |
| ---------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------- |
| Unit                   | parsing, formatting, controller transitions                                                        | Vitest                          |
| Component              | rendering and interaction through the DOM                                                          | Vitest with Testing Library     |
| Story                  | what each fixed state of a reusable component renders, accessibility included                      | Storybook, run by Vitest        |
| Browser and end to end | routing, focus across pages, browser APIs, hydration, transitions, journeys an emulated DOM cannot | Vitest browser mode, Playwright |

One strong contract test beats the same assertion at every layer. Add a broader test only for a real integration risk.

**Each assertion lives in one layer.** A story's `play` function asserts what one fixed state renders: names, attributes and layout. Browser tests own transitions between states, DOM mechanics and journeys. A `play` function that clicks a fixed-state controller only to show nothing moved asserts nothing, so delete it.

**Production code carries no test-only option.** A controller never takes a flag, such as one allowing native form submission, that only a test sets. Shape the environment in the test setup instead: one bubbling `submit` listener in the browser test setup records the submission and prevents the navigation.

## Test as a user

- Query by accessible role and name first, then by label, text or another meaning the user sees. A test ID fits only where no semantic query exists.
- Interact as a user does: focus, type, click, submit and press keys. Reach a condition through the interface, never by calling component methods or mutating internal state.
- Render the DOM, never component instances, and follow Testing Library's [query priority](https://testing-library.com/docs/queries/about/). Use the repository's user-interaction helper where it has one. Low-level event dispatch fits only the browser primitive under test.
- Assert what the user observes: output, accessible state, navigation, focus and the network contract. Private classes, framework internals, reactive calls and call order are implementation.
- Wait for the condition the user observes with an async query, never for a fixed time.
- Cover keyboard behavior and focus order for every custom interaction pattern.
- Prefer explicit assertions to broad snapshots. A snapshot fits a stable serialized contract that reads better whole.
- Keep `vi.mock`'s scope and hoisting visible. When the runtime cannot intercept a module, refactor the boundary rather than trust the mock.
- Name a test after the behavior it observes, in plain language. Group tests by public function, component or journey.

## Behavior matrix

Cover the states the changed contract can reach, and only those:

- Default, each supported variant and boundary values.
- Loading, empty, error, retry, stale and success.
- Disabled, read-only, required, invalid, expanded, selected and pressed, where they apply.
- Text shorthand, composed snippets and omitted optional regions, for a reusable content API.
- Keyboard-only use, focus entry and exit, and focus restoration.
- Long text, missing optional content, localization, right-to-left text, a narrow viewport, zoom and reflow.
- Dark theme, forced colors, reduced motion and contrast-sensitive states, for shared UI.
- Each variant and state on every backdrop that changes its look: canvas, opaque island, translucent surface, popover and dialog.
- Cancellation, responses out of order and duplicate submission, for asynchronous actions.

## Isolation and doubles

- Keep tests deterministic and independent of order. Restore timers, globals, storage, fetch mocks and DOM changes after each test.
- Mock at system boundaries, never inside the unit under test. A small fake with behavior beats a deep mock that repeats the implementation.
- Use real parsing, validation and composition when they are cheap. Over-mocking tests the mock graph instead of the product.
- Control the clock, randomness, locale and network whenever they affect output.
- Make mock failures loud: reject unhandled requests and unexpected calls.

### Network

The unit project of nodelib-config's `SvelteKitVitest` runs offline. Its global `fetch` rejects every request a test does not stub, and `vi.unstubAllGlobals()` restores that rejection. No unit or component test calls a live third-party service.

Build a fresh `Response` for each call. A body reads once, so `mockResolvedValue(response)` hands every later call a consumed body, and the failure looks like a parsing bug in the code under test:

```ts
vi.stubGlobal(
  "fetch",
  vi.fn().mockImplementation(async () => Response.json({ id: "a" }))
);
```

Assert only the request headers the code relies on, such as `authorization` or `accept`, never an exact header set. A harmless change, such as a client dropping `Content-Type` on a request without a body, then breaks no consumer's test.

Pin a performance contract with a direct assertion:

- To prove a body is released, keep the stubbed `Response` and assert `response.bodyUsed` after the call.
- To prove calls run in parallel, return a promise that never resolves, and assert synchronously that every independent call has started. A serial loop then fails at once instead of timing out.

## Stories

Stories are the catalog of every state a reusable component or a screen renders, and Storybook's test run turns each into a test:

- Give every public component stories for its meaningful variants and states: interactive, disabled, error, long content and narrow layouts.
- Show related variants together, with the concise text API and one realistic composed example. Check that an omitted optional region leaves no empty structure or spacing.
- Lay sizes, colors, variants and state combinations out in aligned matrices. Keep docs wrappers free of hover styles, so a table's hover never passes for the component's.
- Keep stories deterministic, self-contained and free of production side effects. Loaders and decorators carry only shared, explicit environment contracts.
- Use realistic interface content. Controller transitions and keyboard mechanics belong in docs and tests, never in an example's title or body.
- Isolate screens and top-layer content in subdocuments on a docs page. Show desktop and mobile examples side by side. Modest scaling helps comparison, but check geometry and touch targets at the native viewport size, on the docs page as well as each story.
- Pin a visual-review story with a fixed-state controller. Clicking, submitting, Escape and an outside click leave the scenario as it is. Distinct states are separate stories, and live transitions belong to browser tests. Locale, theme and story inputs stay configurable rather than duplicated per locale. Native focus, scrolling and text selection keep working: never freeze a preview with an event-blocking overlay, `inert` or `pointer-events: none`.
- Give each public component a docs page with its intent, composition, accessibility contract and examples. Generated controls and ArgTypes are its API reference, rather than a table written by hand. Foundations get pages of their own.
- Accessibility analysis runs on every story, and a violation fails the story test. An exception names a documented false positive or an intentional antipattern story.
- Check contrast in the real browser, on the exact rendered pairs and states, never on palette swatches alone. Automated tools may misread gradients, transparency stacks, pseudo-elements and forced colors, so inspect the computed output too. A result near the threshold is a failure: fix the owning token and keep a margin, rather than disabling the rule or overriding it in a consumer.
- Treat automated accessibility output as a first pass. Check keyboard and focus behavior, and the relevant browser and assistive technology pairs, by hand for complex widgets.
- Stories and docs live in a private workbench, and reusable Storybook configuration in a separate development package. Stories never ship in a component package.
- List each dependency subpath a story imports in Storybook's `optimizeDeps.include`, not only the package. Vite matches entries exactly, and an unlisted subpath is optimized mid-run, which reloads the iframes and fails every story file on a cold cache. CI's cache is always cold, so prove such a fix after deleting `node_modules/.cache` and `node_modules/.vite`.
- A shared preset's representative fixture, such as nodelib's extraction fixture, stays beside the preset in nodelib. A platform tests its own catalogs, screen states and wiring.

## End-to-end journeys

Playwright journeys cover critical journeys and browser contracts, never every visual variant. Every client change updates the journeys it affects, through the existing harness. A repository without one gets the smallest Playwright setup that fits the change.

- Separate a journey's phases with blank lines. When a loop wraps `test.step`, move the step's body into a named function, so the loop reads as the list of cases.
- Use accessible locators and wait for observable readiness. A fixed sleep is never needed.
- Isolate test data, and clean it through the product's own interfaces.
- Point every URL the server under test reads at a local fixture started in a global setup, never at a live or production resource. When the server caches what it reads, give each state its own server through `SvelteKitPlaywright`'s `servers`: the first builds, and the others serve that build. `downtimeServers()` and `downtimeSetup()` from `@a-novel-kit/nodelib-test/playwright` set up the planned-downtime states, and a journey reaches each state's server at `downtimeOrigin(state)`.
- A `page.route` handler sees only the first URL of a redirect chain. To alter a later step, walk the chain with `page.request.get(url, { maxRedirects: 0 })`, read each `location`, and open the altered URL with `page.goto`. platform-studio's failed-exchange journey forges its code this way.
- Capture traces and screenshots on failure where the runner supports them. Transient artifacts stay out of commits.
- Run at least the browser baseline for behavior that depends on browser compatibility.

## End-to-end stacks

A journey runs against disposable services in a compose stack, wired as production wires them. platform-template's `builds/compose.e2e.yaml` shows every pattern below.

- **A service a journey stops joins a holder's network.** The outage journeys stop and start `authentication`, so it runs with `network_mode: service:<holder>`, where a `registry.k8s.io/pause` holder publishes the ports. A restarted container otherwise gets a new host interface, and Chromium fails the page then loading with `net::ERR_NETWORK_CHANGED`.
- **Another platform's production image runs over plain http.** Give its container `PROTOCOL_HEADER: x-forwarded-proto`, and send `X-Forwarded-Proto: http` from the journeys' browser through Playwright's `extraHTTPHeaders`. adapter-node otherwise assumes https, and SvelteKit then rejects every form post to that platform as cross-site. The account platform also names an `https` issuer, which its clients refuse.
- **Authentication admits the callers production gives it.** service-authentication's `service-token-issuer` image stands in for the cluster's issuer, which Authentication trusts through `SERVICE_TOKEN_ISSUER`, `SERVICE_TOKEN_AUDIENCE` and `SERVICE_TOKEN_CALLERS`. `serviceTokenSetup` from `@a-novel-kit/nodelib-test/playwright` draws the platform's tokens from the issuer into the files `SERVICE_TOKEN_PATH` names. Fixtures call Authentication through `callerFetch(subject)` from the same entry, which adds the caller's token in `X-Service-Authorization`.
- **Emails go to Mailpit.** Read them with `searchMail` and `mailLinks` from `@a-novel-kit/nodelib-test/mailpit`, polling with the runner's own `expect.poll` or `vi.waitFor`. A journey that follows an email's link takes it from `emailLink` in `@a-novel-kit/nodelib-test/playwright`, which refuses a link to another origin.
- **A client platform's stack runs the account platform's image,** with a token drawn from the issuer at start, and registers the client in `OAUTH_CLIENTS` on the address of the journeys' server. The account platform's own stack registers a stub client instead, whose callback the test serves and whose code the test exchanges. platform-studio's `builds/compose.e2e.yaml` and `tests/e2e/service-token.ts` show this pattern.

## Screenshot comparisons

A rendered change gets deterministic screenshots of the affected states and viewports, compared with reviewed baselines. Fix data, fonts, locale, theme and motion first. Then inspect the expected, actual and diff images. Fix each unexpected difference, and update a baseline only when the new rendering matches the agreed UI. Review the first baselines of a new screen like any change. Screenshots add to live review and behavioral assertions, never replace them. A change with no rendered surface says so, rather than inventing a screenshot test.

A style assertion in a `play` function turns a visual change into a functional failure, which a screenshot approval cannot waive. Leave styles to the screenshots.

The platforms and uikit compare their screenshots against reference batches kept in Google Drive. Each repository's `CONTRIBUTING.md` describes how to read and approve its diffs. Subscribing a new repository is a sysadmin task, in [visual tests](/sysadmins/visual-tests).

A Vitest browser project, such as uikit's Storybook stories, compares its screenshots through `node-actions/test-playwright` with `runner: vitest`, as the workflows [adoption guide](https://github.com/a-novel-kit/workflows/blob/master/docs/migrations/v1.64.0.md) sets up. Vitest's browser mode adds these rules:

- **Capture the page** with `expect(page).toMatchScreenshot()`. Modal dialogs and popovers render in the top layer, outside every container, so a container capture misses them. In Storybook's Vitest run, the first `body` div is the hidden `sb-preparing-story` wrapper.
- **Declare each screenshot** with a `visual-snapshot` annotation in `beforeEach` or before the first assertion. Vitest accepts `annotate()` only while the test runs, and rejects it in `afterEach` or after a failed soft assertion.
- **Name each screenshot flat,** from `[A-Za-z0-9_-]` with single hyphens: `` `${task.file.name}-${task.name}`.replace(/\W+/g, "-") ``. Vitest resolves only the base name and strips every other character, so a Storybook story ID or a dotted name stops matching its annotation.
- **The annotations are the inventory.** Vitest records a `toMatchScreenshot` artifact only on failure, so the runner lists screenshots from the annotations, and fails a run that writes an undeclared one.

## Coverage

Coverage is a map, not a target, and 100% is not required. A missing error, keyboard, security or state-transition path matters. Uncovered generated glue does not justify a test.

A change is complete when its new behavior has a regression test at the layer that proves it, and every affected test passes:

```bash
pnpm lint
a-novel test --type=pnpm -y
a-novel build --type=pnpm -y
```

## Deep dive: Vitest and Svelte traps

- **Give every Vitest project config file an explicit `root`:** `fileURLToPath(new URL(".", import.meta.url))`. Since Vitest 5.0.4, a project gets its root after `svelte()` has read it. Without one, the plugin starts from the workspace root, leaves Svelte libraries untransformed (`Unknown file extension ".svelte"`) and loads a second Svelte runtime (`lifecycle_outside_component`).
- **Name a config that holds only Vitest options `vitest.config.ts`,** never `vite.config.ts`. Since 4.7.7, `svelte-check` reads `.svelte` files from symlinked workspace packages at their real path, and configures each from the nearest `vite.config.*` or `svelte.config.*`, the Vite one winning within a directory. A Vite config without the Svelte plugin then fails with `No Svelte configuration found in vite config`, as uikit's `packages/storybook-config` did. Vitest tries `vitest.config.*` first, so the name costs nothing.
- **Unit tests read `.env.local`.** Under Vitest, SvelteKit fills `$app/env/private` from the committed `.env.local`, so unit tests run with the local development configuration unless they mock that module. A server default that names a production resource, such as `DOWNTIME_URL`, is then live in a unit test, and only the offline unit project keeps the test from fetching it.
- **Teardown races belong in a browser project,** never jsdom. Exercise the real element API and event queue, including events delivered while a component unmounts, and assert what the user sees rather than Svelte internals.
- **Poll for what a component does once an animation ends,** such as cleanup it chains on `animation.finished`. Chrome can show the animation over, in the computed style and in `getAnimations()`, until the next frame resolves `finished`. Awaiting the test's own read of the animations then proves nothing, while `await expect.poll(() => document.adoptedStyleSheets.length).toBe(0)` does. With `subtree: true` over an infinite animation, such as a skeleton's shimmer, that await rejects once the element hides. A busy CI runner lands in that gap often, and a fast workstation almost never.
- **A Vitest `globalSetup` runs outside any test,** where `vi` cannot run. A global setup that waits for an email polls with a deadline loop.

## References

- [Testing Library guiding principles](https://testing-library.com/docs/guiding-principles/) and [query priority](https://testing-library.com/docs/queries/about/): test the DOM as users perceive and operate it.
- [Vitest guide](https://vitest.dev/guide/): runner, isolation, browser mode and mocking.
- [Storybook accessibility testing](https://storybook.js.org/docs/writing-tests/accessibility-testing) and [UI testing](https://storybook.js.org/docs/writing-tests): rendered state, interaction and automated accessibility checks.
