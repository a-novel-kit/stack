# Svelte

This page holds the rules for Svelte 5 components and SvelteKit applications, in uikit and in every platform. They build on the rules for [browser code](/practices/frontend), which hold here too.

Read the installed Svelte and SvelteKit versions in the lockfile, then the official documentation for that major version, before you choose an API. New code uses Svelte 5 idioms: runes, snippets, callback props and event attributes. Legacy syntax stays only behind an existing public contract that a planned breaking change will migrate.

## Components

A component has one semantic responsibility. Split it by behavior or ownership, never by line count.

- **State lives in the controller nearest its owner,** as [components and controllers](/practices/frontend#components-and-controllers) describes. Pass controller contracts and data explicitly. Context fits only a stable capability the whole tree uses, which threading props would obscure.
- **Components compose like bricks.** Props carry behavior and stable state. Typed snippets, children and neighboring components carry optional content and arrangement. An API that grows presentation booleans or position switches splits in two.
- **One content prop accepts text or a snippet** when both are valid. A collection item keeps a plain text name, for accessibility and typeahead, and takes a separate snippet for its visual content.
- **A wrapper keeps the native element's API.** It forwards attributes and never drops form, focus, keyboard or accessibility behavior.
- **A reusable component holds no route or business orchestration.** A publishable package imports nothing that only a platform has.
- **A shared layout owns geometry only:** responsive behavior and typed composition points. Landmarks, navigation, headings, labels and workflows stay in the consuming app, unless one is a smaller primitive's whole purpose. A layout paints a surface only where its own box needs one, as uikit's `ShellLayout` paints the navigation surface behind its rail and header.

## Reactivity

Runes make data flow explicit. Each one has a single job:

| Rune        | Use                                                              |
| ----------- | ---------------------------------------------------------------- |
| `$props`    | a typed props shape, destructured, with defaults at the boundary |
| `$bindable` | only where two-way ownership is part of the public contract      |
| `$state`    | mutable state the component or controller owns                   |
| `$derived`  | every value computed from state                                  |
| `$effect`   | synchronization with an outside system, returning its cleanup    |

- **An effect never mirrors a derivation.** Compute the value with `$derived`.
- **An effect stays narrow and safe to repeat.** Its dependencies are only what it needs, and no state's validity depends on the order effects run in.
- **An effect never writes state it reads.** The write schedules the effect again. Compute the value with `$derived`, or read the input through `untrack` when the write is a real synchronization. One exception holds: an effect may repair owned state that must keep the repair across later prop changes, such as clamping an active index after the options shrink. That repair converges after one write.
- **A getter stays cheap.** A getter on a controller or store runs on every read, so a clone or a formatter built inside it runs again each time. Compute the value with `$derived` and return it.
- **A tree whose depth comes from data renders flat.** Build a list of `{ node, depth }` entries with an explicit-stack walk, and render the list. A recursive component nests one instance, with its own effects, per level.
- **Components report events through callback props.** Type their payloads and return values. An event that only mutates parent state indirectly is a callback in disguise.
- **Event attributes,** such as `onclick`, replace `on:` directives. One component never mixes the two.
- **Composition APIs take snippets** rendered with `{@render …}`. An existing public slot contract stays until a planned breaking change migrates its consumers.

## Markup

The [HTML and interaction](/practices/frontend#html-and-interaction) rules apply in every template. Prefer a native control over a handler on a generic element.

- **Every accessibility warning from the compiler is a defect.** Suppress only a verified false positive, with the narrow rule name and a comment that says which behavior is satisfied.
- **Content renders as text.** A type annotation is not sanitization, and `{@html}` never takes user-controlled content. nodelib's ESLint preset makes `{@html}` an error in apps.
- **IDs for labels, descriptions and errors are stable.** An ID built from a list index breaks when items move.
- **An `{#each}` block is keyed** by stable identity whenever items can be inserted, removed or reordered.
- **Focus moves on purpose** for dialogs, menus, route changes, validation and content that arrives late.

## Lifecycle

- Keep module initialization and template expressions free of side effects.
- Guard `window`, `document`, storage, observers and browser-only libraries behind a browser-aware lifecycle or environment check, so server rendering and prerendering stay valid.
- Fix a hydration mismatch by making server and client input deterministic. Disabling server rendering only hides it.
- Clean up timers, subscriptions, observers and global listeners when their owner ends.
- In a handler for a native event that can arrive during teardown, read the owning element from `event.currentTarget`. Svelte may already have cleared a component binding. Copy the element to a local before an `await`, since dispatch state ends with the synchronous handler. Test such behavior in a real browser.
- Use actions or attachments for reusable DOM integration, with symmetric setup and teardown.
- Expose an imperative component API only when a host outside Svelte needs it.

## Styling

- Keep styles scoped. `:global` appears only at an application shell or third-party boundary, with its reason in a comment beside it.
- Consume design tokens rather than declaring product values.
- Prefer classes, state attributes and pseudo-classes over inline style strings. A CSS custom property carries a calculated value.
- Keep the logical properties, content flow, reduced motion, forced colors and visible focus that [CSS and layout](/practices/frontend#css-and-layout) requires.

## SvelteKit

- **Server-only code stays in server-only modules.** Secrets, privileged calls and server-only dependencies live in server loads, actions and modules that browser code never reaches.
- **Redirect status codes follow the method.** A form action, or any other `POST`, redirects with `303`. A load redirects with `307`, or `308` for a permanent move. `301` and `302` leave the method to the client, which may turn a `POST` into a `GET`, as [REST APIs](/practices/rest-api) explains.
- **The framework owns the request lifecycle.** Use `load`, form actions, `error` and `redirect`, rather than rebuilding routing or request logic in components.
- **An `error()` thrown from a `+server.ts` endpoint skips `+error.svelte`.** SvelteKit answers with JSON or the static `src/error.html`, by the request's `Accept` header. A route that redirects, but must render the error page on a refusal, is a page whose server load redirects.
- **Data crossing the server/client boundary is serializable.** Validate URL, form, cookie and API input at runtime.
- **Progressive enhancement adds to a working form.** The enhanced path is never the only one that works.
- **Layouts hold shared page structure, and route files hold route data.** Reusable presentation and behavior move into components and modules.

## Published Svelte packages

A published package is a contract with every consumer, so its surface stays deliberate:

- Export only intentional entry points. Package `exports` keep internal modules unreachable.
- Give exported components, props, snippet contracts, callbacks and non-obvious invariants concise JSDoc that describes use and behavior without restating the type. Maintainer comments record only decisions the code cannot show. [Code comments](/practices/code-comments) holds the full rules.
- Compile or lint documentation examples in their declared language. Keep setup imports apart from the composition they illustrate.
- Declare Svelte as a compatible peer dependency, and emit the `svelte` export condition.
- Ship the README, license, declarations and required styles and assets. Keep the app, Storybook, fixtures, tests and source-only tooling out of the tarball.
- Test consumption from the package root, never from private source paths.
- Keep module-level browser state out of a library, so several consumers and concurrent server requests stay isolated.

## Before you push

`pnpm lint` runs `svelte-check`, and the [browser code checks](/practices/frontend#before-you-push) cover tests and builds. For a published package, inspect the archive `pnpm pack` builds, and check that every documented import resolves from it.

## Deep dive: SvelteKit 3 changes

The platforms run SvelteKit 3. Three of its changes catch code written for SvelteKit 2:

- **Route parameter matchers live in one `src/params.ts`.** Its `params` export maps each matcher name to a Standard Schema, such as a service client's zod enum. SvelteKit 3 ignores a `src/params/<name>.ts` file exporting `match`.
- **`redirect()` refuses an external URL** unless it receives `{ external: true }` or an allowlist of origins: `redirect(307, href, { external: true })`.
- **`error()` takes the message as a string,** and extra properties third: `error(404, "Not found", { code })`.
