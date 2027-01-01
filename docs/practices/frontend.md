# Browser code

This page holds the engineering rules every browser codebase shares: uikit, the platforms, nodelib's browser packages and the service JavaScript clients. Svelte has its own [page](/practices/svelte), and so do [tests](/practices/frontend-tests). How an interface looks and reads belongs to uikit, whose [Storybook](https://a-novel-kit.github.io/uikit/) holds the design foundations and guidelines.

The rules aim at code a reader can trust: typed at its edges, accessible by construction, small in the browser, and safe to ship in full to anyone who opens the developer tools.

## Where browser code lives

Code goes where every consumer can reuse it, and nowhere else:

| Code                                                                                   | Home                                                                              |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Visual contracts: tokens, components, Storybook theme and defaults                     | [uikit](https://github.com/a-novel-kit/uikit/blob/master/CONTRIBUTING.md)         |
| Non-visual runtime helpers, Svelte helpers, shared build, lint, test and i18n settings | [nodelib](https://github.com/a-novel-kit/nodelib/blob/master/CONTRIBUTING.md)     |
| A product's shell, screens, copy and behavior                                          | its platform, as [the platform architecture](/architecture/platforms) lays it out |

A piece moves to uikit or nodelib once it meets the bar [the platform architecture](/architecture/platforms#when-a-piece-is-reusable) sets. It is released from there first, then consumed through its public exports.

## How to decide

When two sources disagree, the higher one wins:

1. The repository's contracts and its supported-browser policy.
2. Normative web standards and WCAG.
3. The official documentation of the framework or tool, for the installed version.
4. Maintained guidance from standards bodies and established open-source organizations.
5. Local convention and personal preference.

Check a versioned API against the official documentation of the version in the lockfile, since memory and old answers drift. Keep a coherent local pattern unless it breaks a rule on this page.

A decision that neither policy nor a standard dictates goes in the issue or pull request: the source that informed it, the browser constraint and the tradeoff. A workaround for a framework bug stays marked as temporary, so nobody mistakes it for a rule.

## Browser baseline

Every platform, uikit and browser library targets [Baseline widely available](https://web.dev/baseline): features that have worked in every major browser for at least 30 months. A feature inside the baseline needs no `@supports` wrapper, fallback or vendor prefix. Delete those that remain once their feature becomes widely available. Beyond the baseline, use feature detection and progressive enhancement. Add a polyfill only after measuring the need and its bundle cost.

## Dependencies

Reach first for the web platform, then a workspace package, then a dependency the repository already has. A new runtime dependency needs a stated reason: the capability, its maintainer, its release health, its browser cost, its license, its security posture, and why the current stack cannot provide it. Prefer packages owned by a standards body or an established organization. Code that is straightforward to own stays in the codebase rather than in a narrow personal utility. [Choosing dependencies](/practices/choosing-dependencies) holds the full review.

- Import the narrowest documented public entry point. A deep import into a package's private files breaks on its next release.
- Keep Node-only modules and server-only transitive dependencies out of browser bundles.

## TypeScript

`strict` stays on. Each rule below keeps the type system telling the truth:

- Use `unknown` and narrow it. `any`, a disabled strict check or a broad cast hides the error it silences.
- Model impossible states out with discriminated unions. Represent absence on purpose, never with an empty string, a magic number or a non-null assertion.
- Let inference work inside a function. Type exported values, callbacks, network, storage and component boundaries explicitly. Use `satisfies` to check a value without widening it.
- Import type-only dependencies with `import type`. Write ES modules only.
- Keep domain data serializable unless its boundary supports richer values.
- Validate API, URL, storage, message and DOM data at runtime, even when TypeScript types it.
- Catch `unknown`, and keep the original error as the `cause` when you translate it. Handle every rejected promise.
- Treat arrays and objects you do not own as read-only. `sort`, `reverse`, `splice` and `fill` mutate in place, so use `toSorted`, `toReversed`, `toSpliced` and `with`. Copy with `structuredClone`, which keeps dates and maps that a `JSON.parse(JSON.stringify(…))` round trip loses.
- Keep a declaration out of the statement it feeds. A long literal inside an `if`, a `switch`, a loop header or a call argument becomes a named constant declared just before it. A configuration object passed to its factory, as in `defineConfig({…})`, keeps its idiomatic form.
- Pipes are idiomatic, but a callback longer than three lines passed to `map`, `filter`, `reduce`, `flatMap`, `forEach`, `find`, `some`, `every`, `sort`, `then` or `catch` becomes a named function. Declare it outside the enclosing function and pass what it uses as parameters, so its captures show.

## Naming and files

| Thing                    | Name                                                          | Example                                          |
| ------------------------ | ------------------------------------------------------------- | ------------------------------------------------ |
| Svelte component         | PascalCase, or kebab-case under a platform's `src/routes`     | `Button.svelte`, `error-screen.svelte`           |
| TypeScript or CSS module | kebab-case in platforms and nodelib, lower camelCase in uikit | `access-token.ts`, `authorizationContext.ts`     |
| Test or story            | the source's name                                             | `Button.svelte.test.ts`, `Button.stories.svelte` |
| Exported type            | PascalCase                                                    | `ConsentController`                              |
| Function, value, prop    | camelCase                                                     | `createConsentController`                        |
| True constant            | SCREAMING_SNAKE_CASE, where the package already uses it       | `LANGUAGE_COOKIE`                                |
| Boolean                  | a state or capability                                         | `disabled`, `hasError`, `canRetry`               |
| Event callback           | the behavior it reports                                       | `onSubmit`, `onDismiss`                          |

SvelteKit route files keep the names the router requires. nodelib-config's factories, such as `Eslint` and `SvelteKitVite`, are PascalCase because each names a whole tool's configuration. Prefer a domain name over `data`, `item` or `handler`.

## Components and controllers

A component renders and a controller decides. This split lets a story or a test reach every state from fixed values:

- **A component is pure presentation.** It renders semantic HTML and accessibility state, and translates native events into requests. It owns only DOM mechanics: element references, focus movement, measurements and transient typeahead bookkeeping.
- **A controller owns rendered state and its transitions.** It touches no DOM, renders nothing, and imports no route, storage, session or network code. It may use Svelte's runes in a `.svelte.ts` module.
- **A stateful component takes one controller.** Its contract never splits across bindable props, change callbacks and a controller. A stateless component needs none.
- **A controller exposes semantic methods,** such as `open`, `close`, `select` or `setChecked`, rather than setters. The component reports intent, and the controller accepts, transforms or rejects it.
- **The module exports the controller contract and a configurable default factory.** Any object that satisfies the contract replaces it, including a plain typed object with fixed state and no-op transitions, as a story uses. Controllers compose: inject collaborators, nest child controllers, and derive views of shared state without a second owner.
- **Every rendered state comes from static values.** With fixed props and a fixed-state controller, a story reaches every state, edge cases included, with no timer, fetch, `play` function or user event. Only what the user drives stays outside: focus, the caret, typing in progress and scroll. A state a story cannot reach that way is hidden state, and moves into the controller.

Unit-test a controller's transitions without rendering it. Test the component for DOM semantics, accessibility and rejected transitions.

## HTML and interaction

Native HTML carries behavior that custom code has to rebuild, so start from it:

- Use the element whose behavior you need: `button` for actions, `a` for navigation, labels and controls for forms, landmarks and headings for structure.
- Add ARIA only when HTML cannot express the contract. A role promises its keyboard interaction, focus behavior, state and accessible name, so the code must keep each promise.
- Give every button that does not submit `type="button"`. Submission, validation, autofill and error association work without a pointer.
- Keep source order logical and tab order natural. A positive `tabindex` is never needed.
- Show a visible focus indicator. An outline is removed only for an equal or stronger replacement.
- Persistent state outranks transient input. Selected, checked, expanded, invalid, loading and disabled stay readable while the control is hovered, pressed or focused.
- Let a reusable component take composed content, such as a Svelte snippet, rather than a string-only label prop, when markup or icons are safe there.
- Support keyboard, pointer, touch, zoom, reflow, text spacing and assistive technology. Color, hover, drag and animation are never the only way to understand or operate a control.
- Give media useful alternative text and controls accessible names. Decorative media stays silent.
- Set the document's language, and the language of any passage that differs. Use logical CSS properties, so right-to-left text needs no second implementation.

WCAG 2.2 AA is the floor, and automated checks never prove it alone. uikit's [Accessibility guideline](https://a-novel-kit.github.io/uikit/?path=/docs/guidelines-accessibility--documentation) lists the checks a component passes.

## CSS and layout

Coherence lives in the code, not in a series of visual fixes. Equivalent roles and states reuse the same components, variants, tokens and constants on every screen and at every width. When two drift apart, trace the owning styles and remove the duplicate or compensating rule before adding CSS. Fix reusable behavior in uikit, and keep only real composition differences in the app. Two unrelated roles that merely look alike keep separate code.

Before adding CSS, choose the [screen pattern](https://a-novel-kit.github.io/uikit/?path=/docs/guidelines-designing-a-change--documentation#start-with-the-defaults). For a [collection](https://a-novel-kit.github.io/uikit/?path=/docs/guidelines-content-layout--documentation#collections), look up the [label tones](https://a-novel-kit.github.io/uikit/?path=/docs/foundations-color-system--documentation#labels). For a form, check [control rows](https://a-novel-kit.github.io/uikit/?path=/docs/guidelines-forms--documentation#control-rows) and [where to show errors](https://a-novel-kit.github.io/uikit/?path=/docs/feedback-status--documentation#choose-the-message).

A responsive rule changes geometry, never a control's identity: foreground, surface, opacity, type and interaction states stay the same at every width unless the product says otherwise. Matching token names do not prove matching colors through transparent layers, so check the result on each backdrop the control sits on.

- Prefer normal flow, Grid, Flexbox, logical properties, and container or media queries over layout measured in JavaScript. Put an optional enhancement behind a feature query.
- An action group switches layout with the viewport at 35rem (`@media (min-width: 35rem)`), never with its container. Below, its buttons stack at full width. From 35rem, they fit their labels at the end of the line, as uikit's `ActionGroup` lays them out.
- Start from the smallest viewport, and let the content set the breakpoints. Device-named breakpoints and user-agent sniffing go stale with the next device.
- Take every product color, space, type size, radius, border, elevation and motion from a design token. A raw value fits only a local algorithmic constant with no design meaning. uikit's foundations in its [Storybook](https://a-novel-kit.github.io/uikit/) give the token for each role, and the `uikit-token-contract` check fails on a token uikit does not define.
- Use relative units for type and layout. Keep line height unitless, unless a text style binds it, as uikit's `--text-*` tokens do. Pixels fit device-bound details, such as a one-device-pixel hairline the token contract calls for.
- Keep selectors shallow and scoped to the component. Fix the cascade's ownership rather than reaching for `!important`.
- Keep content whole at 200% text zoom and 400% page zoom. Never clip user content to fit a mockup's height.
- Respect `prefers-reduced-motion`, forced colors, increased contrast and the user's font settings. Motion never carries meaning alone.
- Animate compositor-friendly properties, such as `transform` and `opacity`, and only with a purpose.

## State and data

- Give each piece of state one owner. Derive the rest rather than synchronizing copies.
- Put shareable navigation state in the URL. Keep ephemeral interaction state in the smallest component that uses it.
- Render loading, empty, error, stale and success as explicit states. Keep useful content on screen during a refresh when the product allows it.
- Cancel or supersede outdated asynchronous work, and guard against responses arriving out of order.
- Keep rendering pure. Synchronize with outside systems in the framework's lifecycle, never in a getter, a template or a module's import side effect.
- Keep server-only code, environment variables, credentials and privileged calls out of browser bundles. Every shipped byte and source map is public.
- Enhance navigation and forms progressively where the framework allows it. A failed script or network call degrades on purpose and never strands the user.

## Security and privacy

- Keep secrets and long-lived credentials out of client code, browser storage, logs, analytics and error messages. Each platform's session model keeps tokens on its server.
- Render untrusted content as text. When rich HTML is a real product need, choose a maintained sanitizer through the dependency review, and test its bypass cases.
- Build URLs with the `URL` API, and check the protocol before navigating. Never concatenate markup, CSS, script or query fragments from untrusted input.
- Collect and keep only the data the feature needs. Analytics, remote fonts, third-party scripts, beacons and cross-origin calls need product and security approval first.
- Stay compatible with the Content Security Policy: no generated inline script, no `eval`, no undocumented third-party origin. nodelib's SvelteKit preset sends a strict default policy, which its [README](https://github.com/a-novel-kit/nodelib/blob/master/packages/configs/README.md) describes.

## Performance

- Prefer semantic markup and CSS over JavaScript.
- Lazy-load secondary routes and heavy features, never primary content or the controls a user needs first.
- Reserve the dimensions of media, serve responsive assets, and avoid layout thrashing. Batch DOM reads and writes once a measurement shows imperative layout is needed.
- Measure before optimizing. Applications track user-facing latency and Core Web Vitals. An unmeasured micro-optimization never costs correctness or accessibility.
- Handle offline, timeout, retry and partial responses at the boundary that owns the call. A non-idempotent operation is never retried behind the user's back.

## Before you push

The repository's scripts are the gates. [Test and build](/cli/test-build) explains the CLI commands:

```bash
pnpm format                    # write formatting
pnpm lint                      # formatting, types, ESLint, tokens, i18n
a-novel test --type=pnpm -y    # every pnpm test suite
a-novel build --type=pnpm -y   # production and package builds
```

Run the narrowest package or test while iterating, then every applicable gate before review. A change to routing, server rendering, package exports, the bundler or the server/browser boundary needs the production build, since the dev server hides those failures.

Review rendered UI in Storybook. `pnpm storybook` serves it on port 6006 without opening a browser. Behind WSL or another VM, bind it to IPv4, since the host forwards `127.0.0.1` and not an IPv6-only listener:

```bash
pnpm storybook --host 0.0.0.0
```

## Review checklist

- Semantics and keyboard behavior work without a mouse.
- Focus, zoom and reflow, reduced motion, forced colors, long content, localization and right-to-left text got attention in proportion to the change.
- Persistent states hold under hover, press and focus. Reusable content APIs compose without losing native semantics.
- Trust boundaries validate runtime data and expose no secret.
- Loading, empty, error and success paths are deliberate.
- Tests cover the changed behavior, as [the tests page](/practices/frontend-tests) describes.
- Format, lint, the test suites and the production build pass.

## Deep dive: JavaScript performance traps

[Simplicity](/practices/simplicity) lists the traps every language shares. JavaScript adds these, in the browser and on the server:

- **Deep recursion** throws `RangeError` and keeps every enclosing closure alive. Walk a tree shaped by data with an explicit stack.
- **An async function that awaits itself,** such as a polling `return poll()`, chains one pending promise per turn and keeps them all. Loop with `while` and `await`.
- **Every listener needs a teardown.** Give each `addEventListener`, `setInterval`, observer and subscription a teardown at the same ownership level. Pass an `AbortSignal` as `{ signal }`, so one abort removes them all.
- **`Intl` formatters, `RegExp` objects and collators** cost to build. Create them once per locale or module, never per call, item or render.
- **Server module state is shared.** Every server-rendered request sees it, so keep it immutable or bounded. A per-user entry there is a leak and a privacy defect.
- **An unread response body holds its connection.** On the server, read or cancel every `fetch` body, error statuses included: `await response.body?.cancel()` before an early `return` or `throw`. Node's undici returns the connection to its pool only once the body settles.

## References

Prefer the current version of a source over a remembered rule, and adapt its examples to the installed toolchain and the browser baseline.

| Topic                    | Source                                                                                                                                                                                                                                                                                                              |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Elements, forms, parsing | [HTML Living Standard](https://html.spec.whatwg.org/)                                                                                                                                                                                                                                                               |
| Nodes and events         | [DOM Standard](https://dom.spec.whatwg.org/)                                                                                                                                                                                                                                                                        |
| Requests and URLs        | [Fetch Standard](https://fetch.spec.whatwg.org/), [URL Standard](https://url.spec.whatwg.org/)                                                                                                                                                                                                                      |
| JavaScript               | [ECMAScript specification](https://tc39.es/ecma262/)                                                                                                                                                                                                                                                                |
| CSS                      | [CSS specifications](https://www.w3.org/Style/CSS/specs.en.html)                                                                                                                                                                                                                                                    |
| Accessibility            | [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [ARIA in HTML](https://www.w3.org/TR/html-aria/), [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/) (patterns to verify against real assistive technology)                                                                                                |
| TypeScript               | [`strict`](https://www.typescriptlang.org/tsconfig/strict), [TSConfig reference](https://www.typescriptlang.org/tsconfig/)                                                                                                                                                                                          |
| Svelte                   | [Svelte](https://svelte.dev/docs/svelte/overview), [SvelteKit](https://svelte.dev/docs/kit/introduction), [compiler warnings](https://svelte.dev/docs/svelte/compiler-warnings)                                                                                                                                     |
| Browser support          | [MDN Baseline](https://developer.mozilla.org/en-US/docs/Glossary/Baseline/Compatibility)                                                                                                                                                                                                                            |
| Security                 | [OWASP XSS prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html), [OWASP Content Security Policy](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html)                                                                   |
| Dependency health        | [OpenSSF Scorecard](https://scorecard.dev/), one input beside the maintainer, release, test, vulnerability, license and ownership review                                                                                                                                                                            |
| Design tokens            | [Design Tokens Community Group format](https://www.designtokens.org/tr/drafts/format/) (vocabulary; uikit keeps CSS-native tokens), [GitHub Primer Primitives](https://github.com/primer/primitives) and [IBM Carbon tokens](https://carbondesignsystem.com/elements/themes/overview/) (comparison, never a source) |
