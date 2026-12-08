# Platforms

A platform is one of the A-Novel browser applications, such as the account platform or Studio. Each is one SvelteKit application in one root package, shipped as one container image. Its server keeps what security needs, and the browser does the rest, so one small, always-on server carries many visitors.

This page describes what every platform shares. Each platform's `CONTRIBUTING.md` keeps only its own routes and rules, and links here. [Browser code](/practices/frontend), [Svelte](/practices/svelte) and [frontend tests](/practices/frontend-tests) hold the coding rules.

## What a platform owns

A platform owns its product: its routes, screen and shell compositions, route models, copy and catalogs, supported locales, URL and local-storage policy, and its wiring to the services it calls, from sessions to health. Everything reusable lives in the kit: visual contracts in uikit, and non-visual runtime helpers and tool presets in nodelib, with the Svelte helpers in `@a-novel-kit/nodelib-svelte`. A platform consumes released kit packages through their public exports, and keeps no local copy of a generic helper, preset, visual primitive or Storybook default.

Its configuration files stay thin: they import nodelib's factories and add only product paths, catalogs, environment policy and test selection.

`a-novel/platform-template` starts every new platform, so it tracks the conventions. A pull request that sets or changes a convention in a platform comes with a matching `platform-template` pull request, opened alongside it.

### When a piece is reusable

A visual pattern belongs in uikit once an application can use it without product knowledge, as [uikit's bar](https://github.com/a-novel-kit/uikit/blob/master/CONTRIBUTING.md#what-belongs-here) sets. A runtime helper or a tool preset stays in its platform until a second project needs it, then moves to nodelib, as [nodelib's bar](https://github.com/a-novel-kit/nodelib/blob/master/CONTRIBUTING.md#the-bar-for-additions) sets. Either piece is released from its kit repository first. Then dispatch the platform's Renovate, which brings the release to `master`, as [dependency updates](/process/dependency-updates) describes. Rebase the platform's branch on it, and remove the local version.

Platform work splits into pull requests by user-visible capability or by application boundary, one each.

## Rendering

The server holds the session cookies, refreshes tokens, checks authorization and CSRF, and makes every call that needs a credential. Heavy screens, workflow state and the composition of service results run in the browser. A product feature that adds server work needs a security reason. [The client/server boundary](/architecture/client-server-boundary) explains how to place a behavior.

Platforms deploy with `@sveltejs/adapter-node`, and render on the server by default: the shell, the public pages and the forms that must work without JavaScript. A private route family may opt out with `export const ssr = false` when it is a heavy browser application, such as an editor, whose browser-only behavior is deliberate and tested. Server rendering is never disabled globally to hide unsafe module code or a hydration bug.

SvelteKit's CSRF check and `event.url` read the platform's origin, and a sign-in builds its redirect URI from `event.url`. nodelib's `SvelteKitVite` bakes `ORIGIN` into a build for a known address, such as the Playwright server. adapter-node reads `ORIGIN` at start only when the build set no `paths.origin`. Production sets neither, so a deployment derives the origin from each request's `Host`, over https unless `PROTOCOL_HEADER` names a header. Production's load balancer ends TLS, so https holds there.

Pages render user content as text, and ESLint rejects `{@html}` in every platform, as [Svelte](/practices/svelte) explains.

### Configuration

`src/env.ts` declares each variable the platform reads. A variable stays server-only unless it is declared public, which sends it to the browser. The server reads each value when the app starts. ESLint rejects `import.meta.env`, because Vite inlines every value read through it into the browser bundle. Each platform's README lists its variables.

## Where code goes

A platform has two layers, as a service has handlers, core and data access. `src/routes` mirrors the URL: each directory is a path segment or a route group, and holds everything only its routes use. `src/lib` holds what the whole app shares, split by where the code runs and named by concern, never by route. To find anything on screen, open the directory of its URL and walk up. Past `src/routes`, look in `src/lib`.

A file sits in the deepest directory that holds every route using it. A route group `(name)` holds at least one route, and exists to share a layout or code among them.

| What you see                                       | Where it lives                                                                                             |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| The page at `/a/b`                                 | `src/routes/…/a/b/+page.svelte`, which only builds the controller and sets the document title              |
| What that page renders                             | `screen.svelte` beside it, one per directory                                                               |
| Its state and transitions                          | `controller.svelte.ts` beside it                                                                           |
| A dialog or panel inside that screen               | `<part>.svelte` beside the screen, its controller in the same `controller.svelte.ts`                       |
| What the page loads and the forms it submits       | `+page.server.ts`, unless several routes share them                                                        |
| A frame around several pages: shell, rail, banner  | the directory holding them: `+layout.svelte`, `+layout.server.ts`, `screen.svelte`, `controller.svelte.ts` |
| The index page of a framed directory               | a group named for that page, as `(app)/(home)/`, so its screen keeps its own directory                     |
| The error page                                     | `src/routes/+error.svelte`, with `error-screen.svelte` beside it                                           |
| An address with no page: callback, logout, probe   | `+server.ts`, or a `+page.server.ts` whose load redirects when a refusal must render the error page        |
| Sign-in, callback and logout                       | `src/routes/auth`                                                                                          |
| Health probes                                      | `src/routes/ping`, `src/routes/healthcheck`                                                                |
| One screen several routes render                   | the group holding them                                                                                     |
| Code the routes under one directory share          | that directory: `<concern>.ts`, or `<concern>.server.ts` for server code                                   |
| A component routes across the app render           | `src/lib/ui/<Name>.svelte`, its context in `src/lib/ui/<concern>.svelte.ts`                                |
| App-wide pure logic: URL codecs, forms, view types | `src/lib/application/<concern>/`                                                                           |
| App-wide browser adapters: storage, telemetry      | `src/lib/client/`                                                                                          |
| Sessions, service clients, downtime                | `src/lib/server/<concern>/`                                                                                |
| Configuration                                      | `src/env.ts`, `src/lib/server/runtime-config.ts`                                                           |
| Locale per request, tracing                        | `src/hooks.server.ts`, `src/instrumentation.server.ts`                                                     |
| Visible text                                       | `src/lib/i18n/locales/<locale>/common.yaml`, under a top-level key named for the screen showing it         |
| Stories and docs                                   | `<file>.stories.svelte` and `<file>.mdx` beside the component, `story.svelte` for a shared harness         |
| Tests                                              | beside the file and named after it: `screen.svelte.test.ts`, `controller.test.ts`, `page.server.test.ts`   |
| Server code driven across routes with one session  | `request.test.ts` in the deepest directory holding those routes                                            |
| Helpers shared between tests                       | `*.fixture.ts` modules, which coverage leaves out                                                          |
| A journey across pages in a browser                | `tests/e2e/<journey>.spec.ts`                                                                              |

SvelteKit reserves the `+` prefix, so the test of `+page.server.ts` is `page.server.test.ts`, and the test of `+server.ts` is `server.test.ts`. SvelteKit also reads a bare route-file name, such as `error.svelte`, as a missing prefix, hence `error-screen.svelte`. A route test may mock the authentication context, so the request suite, which drives loads, actions and endpoints through the real session with only `fetch` stubbed, keeps a file of its own. Route directories keep SvelteKit's lowercase names, and components in `src/lib/ui` are PascalCase.

### Dependencies point inward

SvelteKit refuses to bundle a `*.server.ts` module, or anything under `src/lib/server`, for the browser. Server-only code always sits behind one of the two.

- `src/lib` never imports from `src/routes`.
- A route imports only from its own directory, the directories above it, and `src/lib`.
- Screens, their parts and `src/lib/ui` import no route globals (`$app/state`, `$app/navigation`), storage, cookies, environment, secrets or network clients. The route files and adapters bring those in.
- Inside `src/lib`, a module imports from its own top-level folder, such as `src/lib/server`, by a relative path, and from any other folder through `#lib/`.

## Building a screen

A screen is three files beside the SvelteKit entrypoint:

- `screen.svelte` renders state and reports what the user asked for. It accepts one screen controller.
- `controller.svelte.ts` owns that state and its transitions, with no DOM, route, storage or network access.
- `+page.svelte`, or `+layout.svelte`, only connects them, and sets route metadata such as the document title. No connector component sits in between.

`story.svelte` gives a screen a fixed-state controller for Storybook, and the shell in `src/routes/(app)` of `platform-template` is the worked example.

### Storybook first

Build every screen in this order:

1. Define the controller contract: serializable rendered state and semantic transition methods.
2. Build the screen, with no route, session, storage or network import.
3. Add a deterministic story per meaningful state: loading, empty, error, success, permissions, narrow and wide layouts, long translations and interaction states. `pnpm storybook` shows them without live services.
4. Add component and interaction tests at the screen's boundary.
5. Implement the controller and unit-test its transitions.
6. Wire the route last: the route file builds the controller from loads, actions, URL state, storage and browser adapters.
7. Add an end-to-end test only for a critical journey that smaller tests cannot prove. Every committed browser test runs in CI.

Stories are an executable design surface, not production fixtures. Their mocks are typed, local, deterministic and unable to reach a real service. Route files translate backend and framework results into the same controller contracts the stories exercise.

### Wiring

The wiring passes route inputs, such as load data, form results and the URL, to the controller as getters, and the controller derives its model from them. A part the visitor edits until the next input is a writable `$derived`. Unit tests compile Svelte for the server, where such an assignment never resets, so a browser test covers the reset.

A screen renders from its props and its controller alone. The wiring reads the app's contexts, such as the planned downtime or the telemetry preference, and passes their values through the controller. The root layout creates those two with `createPlatformDowntime` and `createTelemetryPreference` from `@a-novel-kit/nodelib-svelte`, and installs each with its `set` function, such as `setPlatformDowntime`. The localization context is the one context a screen reads itself. A story then reaches every state with a fixed controller.

### Storybook setup

The shared preview, theme, decorators, fixed-state controllers (`fixedOpen`, `fixedConsent` and the others) and test defaults come from uikit's development package, `@a-novel-kit/uikit-storybook`. Its preset adds the noindex heads and pre-bundles its own entries. A platform's `.storybook` keeps only product context and story discovery.

The preview imports `@a-novel-kit/uikit-tokens/canvas.css` beside the application's `lamp.css`, as the root layout does. Every story then renders on the application's canvas, lamp and root text style. Without them, a screen is reviewed, and its contrast tested, on a flat canvas the application never shows.

### Screen layout

uikit's guidelines in its [Storybook](https://a-novel-kit.github.io/uikit/) hold the design rules, [Forms](https://a-novel-kit.github.io/uikit/?path=/docs/guidelines-forms--documentation) among them. A platform screen meets these in particular:

- Content flows in one column at every width, so reading order matches keyboard order.
- Every form sits on an island, a uikit `Card` or a `Dialog`, never on the page canvas.
- Submit buttons span the form below 35rem, and fit their labels at the end of the line from 35rem, as uikit's `FormActions` lays them out. Twice the field gap separates them from the last field.
- Errors and confirmations sit directly above the action they concern. Every failure, refusal or warning renders in a toned box, `Alert`, `InlineMessage` or a page-level `StatusState`, never as plain text.
- Every titled group is a uikit `Section` above its cards. Rows that share a card part with `Separator` or `--color-border-divider`. A surface of the application's own that holds controls carries `data-island`.
- Every value in the application's CSS comes from a uikit token: text takes a `--text-*` style, and each space, size and color the token its role gives. `pnpm lint` and CI's `lint-tokens` job run `uikit-token-contract src`, which also fails on a token uikit no longer defines. A browser drops an undefined token silently, so types and tests stay green without it.

## Root layout

The shell lays itself out with uikit's `ShellLayout`, and renders its own landmarks, links, labels, account widget and drawer into the layout's `rail`, `header`, `banner` and `children` snippets. On a wide screen, the layout keeps the maintenance banner stuck to the top of the workspace. On a narrow one, it fixes the phone header to the screen and moves the banner to the foot. It sets `--shell-sticky-top` to the height of what covers the top, and `--shell-sticky-bottom` to the banner's size when the banner sits at the foot, which uikit's `StickyBar edge="end"` reads. A page's own sticky part, such as a tab bar, sits under `--shell-sticky-top`.

The root layout imports `@a-novel-kit/uikit-tokens/canvas.css` beside `tokens.css`. That stylesheet paints the canvas color on `html`, and the lamp on a fixed `body::before` layer with `will-change: transform`, since iOS drops a fixed layer without a compositing layer of its own once the page scrolls far. It also sets the body's font and the 20rem reflow floor, and styles the links iOS makes of an email address or a date (`a[x-apple-data-detectors]`) as plain text. Chrome on iOS still moves fixed layers as its toolbar collapses ([WebKit bug 297779](https://bugs.webkit.org/show_bug.cgi?id=297779)) and can lose the lamp, which Safari keeps. No CSS works around it.

The root layout links its icons as files, imported with `?no-inline`, since Vite inlines a small image as a data URL. It includes an opaque 192px `apple-touch-icon`. `/favicon.ico` redirects to the icon, because a password manager's icon service, such as Bitwarden's, downloads it from there and cannot read a data URL.

## State ownership

Every state has one owner:

| Owner                     | Holds                                                                      |
| ------------------------- | -------------------------------------------------------------------------- |
| Path and search params    | shareable, navigation-relevant UI state                                    |
| Shared preference cookies | a setting every Agora app shares on a device, such as the rail or language |
| Local storage             | one app's non-sensitive preferences and recoverable drafts                 |
| A browser database        | the browser's copy of a small, bounded set of service resources            |
| Server session cookies    | authentication credentials                                                 |
| Component memory          | transient interaction and form input that should not survive navigation    |

- **The URL** has central codecs that validate every value, choose deliberate defaults and preserve unrelated parameters. Read the address bar as `page.shallow?.url ?? page.url`, so no page keeps its own copy of the URL or a `popstate` listener.
- **Shared preference cookies** are named by `@a-novel-kit/nodelib-browser/preferences`, which keeps them on `PUBLIC_PLATFORM_DOMAIN`. The server reads them, so the first paint shows the setting and nothing flickers into place. The browser writes a setting a control toggles, such as the rail. A form's action writes a setting saved with a form, so it works without JavaScript: the account's Preferences tab saves the language, and every platform's request hook reads it before `Accept-Language`.
- **Local storage** keys are namespaced and versioned. Migrate or discard an unknown version, and read storage only behind an adapter that is safe under server rendering.
- **A browser database** is IndexedDB, and [the deep dive](#deep-dive-the-browser-database) describes it.
- **Session cookies** carry the `__Host-` prefix, which the browser accepts only with `Secure`, `Path=/` and no `Domain` ([RFC 6265bis §4.1.3.2](https://datatracker.ietf.org/doc/html/draft-ietf-httpbis-rfc6265bis#section-4.1.3.2)), so a sibling host cannot plant a session. They also carry `HttpOnly` and an intentional `SameSite` policy, and their names include the platform's. Chromium, which runs the browser tests, accepts them from `localhost` and `127.0.0.1` over plain http, so local stacks keep working. Renaming a cookie signs everyone out once.

One state never lives in two owners. A URL change that is a navigable choice pushes a history entry, and a normalization or a high-frequency adjustment replaces it. Server rendering and the first hydration derive the same visible state, and client-only preferences apply after the browser boundary.

Passwords, short codes, access tokens, refresh tokens and unredacted backend errors are never persisted, and tokens never reach browser storage, page data, logs or stories.

## Forms and failed reads

### Forms that edit a stored value

uikit's [Forms guideline](https://a-novel-kit.github.io/uikit/?path=/docs/guidelines-forms--documentation) sets when a form validates. A form that opens on a stored value, such as the account's username or the interface language, disables its submit while the draft equals that value or breaks a rule, and a blank form validates at submit. A platform compares the draft after the trimming the service applies. Without scripts the draft never reaches the page's state, so the disabling waits for the page's scripts to run, as the account's `scripted` flag does. Until then, the button stays enabled and the server validates. A choice only scripts can change, such as uikit's `Select`, needs no such gate.

### Data a read could not bring

A failed read shows no error when the page cannot do without the data:

- **Static data** is what a page always shows about the visitor, such as the account's name, picture, email or settings. It holds its place with uikit's `Skeleton`, and is read again for good, on a backoff that settles at one read every 3 minutes.
- **Dynamic data,** such as a paginated list, retries a few times on the same backoff, then shows its error in a toned box.

Both go through `retryWhile` from `@a-novel-kit/nodelib-svelte`. The server load names a key with `event.depends`, and each attempt calls `invalidate` on it, so a retry re-runs only what is missing. A run holds one timer, which the calling component's teardown clears. A bounded run passes `onError: (error) => telemetry.captureError(error)`, which receives the failure that ends it. Retry only idempotent reads. Hold a retry while a form whose state derives from the data is open, since new data resets the form.

### Planned downtime

The controls tied to static data keep working while it is missing. A planned downtime that stops them disables them, and the shell's stay:

- The sign-in and register links stay for a visitor without an account session, and the account link and logout for one with it. A refresh-token cookie tells them apart when Authentication cannot.
- Every authentication dialog keeps its form, with a maintenance alert above a disabled submit.
- A page left open through a downtime starts its loads again, and shows what a new visit would.

## Sessions and server policy

The platform server is the only caller of the platform services. It is a backend for the browser:

- **Forms post to same-origin server actions and work without JavaScript.** The action validates input, calls the typed service client, rotates session cookies and returns a small serializable result. Scripts may improve focus, pending state and dialogs, never become the only way to submit or recover.
- **Service-owned fields reuse the runtime schemas the typed service client exports.** App-owned input extends them in a small validator beside the forms, as the account's `src/lib/application/auth/forms.ts` does. uikit renders fields and errors, so no other form component layer, such as Formsnap, comes in.
- **The server enforces permissions again.** Server loads establish the session and authorization context, and every privileged route and action checks it, as `requireAuthorization` does. What the UI hides is convenience.
- **One request checks its session once.** SvelteKit runs the layout and page loads in parallel, and each would otherwise ask Authentication on its own. One authentication context per request lives in a `WeakMap` keyed by `event.cookies`, which every hook, action and load of the request shares. A cookie write discards the cached check.
- **Authentication checks a session at most once every five minutes per visitor.** A `__Host-<platform>_session_checked` cookie with `Max-Age=300` marks the last check, written after every successful check, refresh or sign-in. While it is present, the server verifies the access token offline with nodelib-server's `createJwtVerifier`, against the `auth` keys JSON keys serves at `JSON_KEYS_SERVICE_URL`. Any doubt falls back to Authentication's `GET /v2/session`. The marker needs no signature: a forged one only trusts the token until it expires, as every offline verifier does. Authentication still refuses an ended session wherever it issues something, so the window changes only what a platform shows. A sign-out on another platform reaches this one within five minutes.
- **An anonymous session starts only when an anonymous protected operation needs one.** An ordinary page load never mints a token to render signed-out UI. Its cookie lasts until the token expires, since a visitor gets only a few anonymous tokens and a browser restart must not spend one.
- **Every service call goes through one wrapped `fetch`,** which each service client receives as its `fetcher`. It forwards the visitor's address in `X-Client-IP`, read with `event.getClientAddress()`, which adapter-node takes from `ADDRESS_HEADER` and `XFF_DEPTH` behind a proxy. It also sends the platform's service token in `X-Service-Authorization`, read from `SERVICE_TOKEN_PATH` on every call, since the kubelet replaces the file before the token expires. Services rate-limit by that visitor. Without the header, every visitor shares the platform's budget.
- **A service's `429` reads as too many attempts,** neither an outage nor a signed-out state.
- **One server-owned boundary refreshes a rejected or expiring session.** Only a definitive authentication rejection clears the cookies. A network failure, a timeout or a downstream 5xx keeps them and shows a recoverable unavailable state.
- **Service failures map to stable error categories** the user sees. The server logs only sanitized operational context, and no UI copy exposes service internals or secrets.
- **Logout ends the session through the service, then clears the cookies.** The session spans every platform, so each finds it ended at its next check, within five minutes. A failed revocation still clears the cookies, since the visitor asked to leave this browser signed out.

### Response headers

The request hook sets the headers every response shares:

- `Cache-Control: private, no-store` on every response that sets cookies or carries no `Cache-Control` of its own, signed in or not ([RFC 9111 §5.2.2.5](https://www.rfc-editor.org/rfc/rfc9111#section-5.2.2.5)). The sign-in redirect that sets the PKCE cookie gets it too. Any other response keeps its route's policy, as an asset whose name carries its hash keeps a year-long `immutable` one.
- `X-Frame-Options: DENY`, beside the `frame-ancestors 'none'` of the Content Security Policy that nodelib's preset sends, so no site frames any page ([RFC 9700 §4.16](https://www.rfc-editor.org/rfc/rfc9700#section-4.16)).

### Email links

A page that completes a one-time code from an email, such as the account platform's pages under `/ext`, never echoes its code:

- A `GET` only parses a sanitized display model. It never verifies or consumes the code.
- Completion posts to the current URL, so no hidden field duplicates the credential. The result redirects, POST/redirect/GET, to a clean URL that carries only a status.
- The response sends `Cache-Control: no-store`, `Referrer-Policy: strict-origin` and an `X-Robots-Tag` that keeps it out of indexes. With `no-referrer`, a browser sends `Origin: null` on a native form post, which SvelteKit's CSRF check rejects.
- The raw code, target, password or token never passes through load or action data, rendered HTML, stories, logs or error copy. Rejected, expired, consumed and unknown targets collapse into one outcome when the service cannot safely tell them apart.

## Signing in through the account platform

The account platform, `account.storyverse.fr`, is the only platform that asks for a password. It serves every sign-in, registration and account form: the sign-in dialog, the waitlist, account creation from an invitation, password reset and email changes. Every other platform is a client. It signs people in through the account platform with the OAuth 2.0 authorization code grant and PKCE S256 ([RFC 6749 §4.1](https://www.rfc-editor.org/rfc/rfc6749#section-4.1), [RFC 7636](https://www.rfc-editor.org/rfc/rfc7636)), which Authentication serves. A person already signed in on the account platform comes back signed in without a form.

A client's shell keeps only these account controls:

- A sign-in link to its own `/auth/sign-in?returnTo=<page>`.
- A registration link to the account platform's `/account?auth=register`, which requests an invitation.
- Once signed in, a link that opens the account platform in the same tab, and the logout form. The link shows the visitor's username and picture, read from the profile service and loaded from the account platform's public picture route. An account with no profile yet falls back to its email handle and initials. While the profile cannot be read, the link holds a skeleton and the platform retries, so the profile service stays out of the platform's readiness.

Infra registers every platform but the account platform in Authentication's client registry. The platform's name is its client ID, and `/auth/callback` on its host is its one redirect URI. The client serves three routes, with the shared protocol in `src/routes/auth/sign-in.server.ts`:

1. **`/auth/sign-in`** is a page whose server load draws a `state` and a PKCE verifier, keeps them with a same-origin `returnTo` in a 10-minute `__Host-` cookie, and redirects to the account platform's `/authorize`. A page renders `+error.svelte`, so a refusal such as a planned downtime shows the maintenance page.
2. **`/auth/callback`** reads a response parameter only when it is given once. It refuses the response before any service call unless `state` matches the cookie and `iss` is the account platform's origin ([RFC 9207](https://www.rfc-editor.org/rfc/rfc9207)). It exchanges the code with its verifier and redirect URI through the typed client, then redirects to `returnTo`, checked again since a planted cookie could name another site. The redirect carries `Cache-Control: no-store` and `Referrer-Policy: no-referrer`, so the code leaves the address bar and reaches no referrer.
3. **`/auth/sign-in/failed?returnTo=<page>`** is the signed-out page a failed sign-in lands on, with a retry. `temporarily_unavailable`, `server_error` and outages read as unavailable, a `429` as too many attempts, and any other refusal as rejected.

### Protected pages

A visitor without an account who opens a protected page lands on the login dialog itself, with no page in between asking them to sign in. A route that needs an account calls `requireAuthorization` (`src/lib/server/auth/authorization.ts`) in each of its loads and actions, and wraps its screen in uikit's `ProtectedPage`. On a client platform, a protected load without a session redirects with `307` to `/auth/sign-in?returnTo=<page>`, which leads to the account platform's dialog, and an action redirects there with `303`. `ProtectedPage` only waits while that happens, or shows the forbidden and unavailable states. Each platform's `CONTRIBUTING.md` says which of its pages stay open.

### Account rulings

- **Accounts come only from waitlist invitations** while the platform earns nothing. A visitor asks for an invitation, an operator invites the address, and the invitation link creates the account with a password. Until the waitlist is retired, no other path creates an account: no form, service call or identity provider such as Google. "Register" ("M’inscrire" in French) opens the invitation request on every platform.
- **The minimum password length stays 4,** and is never raised. Every new-password field shows the 15-character hint the [Forms guideline](https://a-novel-kit.github.io/uikit/?path=/docs/guidelines-forms--documentation) describes, as advice, never a validation error.

## Telemetry and consent

### Server traces

nodelib's `SvelteKitVite` turns on SvelteKit's server spans. The platform declares `OTEL` in `src/env.ts`, and starts `@a-novel-kit/nodelib-server/telemetry` from `src/instrumentation.server.ts` with `untracedRoutes: ["/ping"]`, flushing it on adapter-node's `sveltekit:shutdown` event. The deployment's standard `OTEL_EXPORTER_OTLP_*` variables pick the backend, and without an endpoint spans print to stdout. The setup traces the global `fetch` into services, keeps every trace even when the caller did not sample it, and redacts query values from recorded URLs. Secrets therefore go in the query, never in a path segment, which is recorded as is. In production, the spans reach Grafana through the cluster's Alloy. nodelib-server's [README](https://github.com/a-novel-kit/nodelib/blob/master/packages/server/README.md) details the setup.

The `handle` hook calls `traceResponse` with the event and the response `resolve` returned. It names SvelteKit's request span, `sveltekit.handle.root`, after the route ID, as `GET /(studio)/projects`. A request that matched no route keeps the method alone, so a path never names a span. It also records the response's `http.response.status_code` and marks a 5xx as an error, since SvelteKit renders a failing load as a 500 page without failing the span. Span metrics split traffic by that name and class each request by its code and status.

A new platform, or a change to its routes, form actions or the services it calls, updates its Grafana coverage in infra, as infra's [Grafana coverage](https://github.com/a-novel/infra/blob/master/docs/grafana.md) describes.

### Browser telemetry

The browser reports to Grafana Faro through the consent-gated `@a-novel-kit/nodelib-browser/telemetry`, and only once the visitor accepts. Each platform's Faro app lives in infra's Grafana root, and the cluster hands its collector URL to the platform as `PUBLIC_FARO_URL`. A deployment without it reports nothing and asks nothing. The Content Security Policy's `connect-src` names the collector's origin, which a `'self'` default refuses. The consent works this way:

- The root layout renders uikit's `ConsentBanner` first in the reading order, with the platform's wording, and shows it only while the device records no answer.
- One answer covers every Agora app. The browser keeps it in a cookie on the domain every platform shares, `PUBLIC_PLATFORM_DOMAIN`, where nodelib's `consentDomain` option writes it. The root layout's server load reads the cookie, so the page renders the answer from the start.
- The answer lives in one reactive preference that the root layout shares through a context. The banner's visibility derives from it once the page runs in the browser, and a `/privacy` page changes it with a `Switch`. No other screen repeats the switch.
- A signed-in visitor changes the answer from their account's privacy tab, `/account/privacy`, beside the account's own settings. Every platform's `/privacy` stays public for signed-out visitors and sends signed-in ones to that tab. The shell lists Privacy under the sign-in links, only for a visitor who is not signed in, and only while the platform collects browser telemetry.

A tracker, analytics or third-party script needs a consent decision on its planning issue first.

## Localization

Every visible string, accessible name, validation message, title and piece of metadata lives in the YAML catalogs under `src/lib/i18n/locales`, under the top-level key of the screen or component that shows it. Logs and protocol tokens stay out of them. How copy reads follows [Writing copy](#writing-copy).

- **Text is translated where it renders.** Components read the request- or tree-scoped i18next instance from the shared context, and call `t()` with a literal key: a key computed from a map hides it from extraction. The rest of the code passes stable domain and result codes, which components translate.
- **Each message lives in its catalog alone.** No `*Copy` interface, copy-builder function, story-only dictionary or table of `(t) => t("key")` selectors mirrors it. Never replace the catalogs with generated per-message functions, in the Paraglide style, merely for type safety: the generated catalog types already give it.
- **Plurals and variants use the message format,** never key concatenation or grammar in code.
- **uikit owns the copy of its access and page states,** in English and French. A platform overrides it in its own `uikit` messages. A page title that needs that copy reads it through uikit's `useMessages()`, bound under a name the extractor ignores, as `const uikitText = useMessages().t`, since nodelib's preset extracts every `t(…)` and `*.t(…)` call into the app's catalog.
- **The same provider wraps the application, its stories and its component tests.** Decorators and test wrappers may select the locale and catalogs, never redeclare messages.
- **Localization state is per request** under server rendering. A mutable process-wide locale or dictionary leaks one visitor's language into another's request.
- **nodelib's preset does the extraction, types and status checks.** The platform supplies its locales, paths, namespaces and exceptions, and the preset's extraction fixture stays in nodelib. Keys stay statically discoverable, and no hosted translation service or network call runs at build or run time.
- **Stories exercise long translations and a second locale.** Logical layout keeps a path open to right-to-left languages.

### Writing copy

uikit's [Content and layout guideline](https://a-novel-kit.github.io/uikit/?path=/docs/guidelines-content-layout--documentation) sets how copy reads in every Agora app: the register each role of a string takes, the vocabulary each concept keeps, and the punctuation of each language, the French colon ruling included. A platform's `CONTRIBUTING.md` adds only its own terms.

### Checking translations

After any copy change, run the extraction, review both languages, then check:

```bash
pnpm i18n:extract
pnpm i18n:check
```

The extraction also regenerates the catalog types, which are never edited by hand. They embed the English text, so an edited English value needs the extraction as much as a new key does. CI runs the same checks in the `lint-translations` job, which compares the branch with its merge base on `master` and reports every problem in one run:

| Check     | Fails on                                                                                      | Accepted by                     |
| --------- | --------------------------------------------------------------------------------------------- | ------------------------------- |
| Structure | Catalogs out of sync with the code, stale generated types, unused keys, translation-only keys | Nothing                         |
| Gaps      | A translation the branch left empty (`""`), which renders the English text                    | `allow-incomplete-translations` |
| Drift     | An English message the branch changed while its translation kept its value                    | `allow-translation-drift`       |

A changed meaning gets a new key. The old translation stops matching, and the new key shows as a gap. An English-only fix, such as a typo, keeps its key and takes `allow-translation-drift` once the translation is checked. Adding or removing a label reruns the check. Each label approves one commit, so a push removes both.

## Container and health

Each platform ships one multi-stage root `Dockerfile`. It builds the locked root package, and runs the production SvelteKit server as a non-root user. [Containers](/practices/containers) holds the shared image rules.

- CI builds the real image, not only the Node build. The frozen install runs inside that image, and its Node pin stays compatible with every locked dependency's engine. A floating Node on the CI host would hide a stale image pin.
- Node.js 25 and later ship no Corepack, so the image installs the pnpm release `packageManager` pins with `npm install --global --ignore-scripts "pnpm@<version>"`. The `pnpm@` stays literal, or hadolint cannot see the pin (DL3016). `PNPM_HOME` and its `bin` directory sit on `PATH` before any global pnpm command.
- Private-registry credentials arrive as BuildKit secrets, and the temporary registry config leaves in the same layer. The final image holds neither credential nor build-only tooling.
- adapter-node records each client file's size, SHA-256 ETag and precompressed sizes in `build/adapter-node.js` when it copies the client output. A file changed after `vite build` is served with a stale length and ETag, and a file deleted from `build/` stays listed. Change client code only while bundling, in a Vite plugin, and remove build-only files, such as source maps, from `.svelte-kit/output/client` before the adapter copies it.

Two probes answer the cluster and the operators:

- **`GET /ping`** is liveness, with no downstream call. The image's `HEALTHCHECK` uses it, so a service outage never restarts a healthy platform process.
- **`GET /healthcheck`** is readiness. It probes, with bounded timeouts, only the registered, typed services the platform needs to serve, and returns a stable nested status map, `503` on any failure. It sanitizes errors and keeps partial results, so one failure never hides the others. Configuration selects among known clients, and no request parameter ever becomes a probe URL.

An end-to-end test of `/healthcheck` expects `200` against the real service stack. A unit test that mocks `fetch` asserts whatever path it was written with, so it cannot catch a probe aimed at a route the service does not serve.

## Testing

| Suite      | Covers                                              | Command               |
| ---------- | --------------------------------------------------- | --------------------- |
| Unit       | Application logic, server modules, controllers      | `pnpm test:unit`      |
| Browser    | Component behavior in Chromium                      | `pnpm test:browser`   |
| Storybook  | Every story's interactions and accessibility checks | `pnpm test:storybook` |
| End to end | Real journeys against disposable services           | `pnpm test:e2e`       |

`a-novel test --type=pnpm -y` runs every suite. CI runs on pull requests, drafts included, and in the merge queue, and each lint and security check is a job of its own, so a failure names its concern. The `with-feature-env` label publishes the pull request's image as `ghcr.io/a-novel/<platform>:pr-<number>` for its current commit, and a push removes the label.

### End-to-end journeys

The journeys run the production build against disposable services, and replay the essential forms with JavaScript disabled. [End-to-end stacks](/practices/frontend-tests#end-to-end-stacks) describes how a platform's stack is wired. Each platform's `CONTRIBUTING.md` says how to run its journeys, which ports its stack needs, and how to read and approve its screenshot diffs. [Visual tests](/sysadmins/visual-tests) subscribes a repository to its Drive references.

A change to a platform's shell or pages can break another platform's journeys, which drive its published image. They fail only once that image's pin moves, in the other repository. Search every other platform's `tests/e2e/` for each accessible name you move or remove, and fix the journeys that use it in a pull request that also bumps their pin.

## CI and publication

The required pipeline runs formatting and style checks, type checking, translation checks, unit and component tests, Storybook tests with accessibility checks, the production build, the static Storybook build, the dependency audit and the container build.

Each push to `master` publishes the static Storybook to GitHub Pages through the shared action, and production runs the container. The Pages workflow uses GitHub's own artifact and deployment actions, declares the Pages environment, and never cancels a deployment in progress. Storybook is public, so it carries no secret, private environment value, source map holding a secret, or production credential.

## Review checklist

- Screens render their whole state matrix in Storybook before route wiring lands.
- Keyboard, focus, narrow layout, long copy, reduced motion and the automated accessibility checks pass.
- The catalogs are the only declaration of visible messages, and the app, stories and tests share one localization provider.
- URL codecs round-trip, invalid parameters normalize predictably, and persisted preferences are versioned and safe under server rendering.
- No credential reaches browser storage, logs, client bundles or serialized page data.
- Server actions and session transitions have unit tests, expiry and downstream failure included.
- `/ping`, `/healthcheck`, the production build, the Storybook build and the container are verified.
- Every affected journey and screenshot comparison ran and was reviewed.

## Deep dive: the browser database

A page that lists a small, bounded set of service resources, such as Studio's projects, keeps the browser's copy in IndexedDB. The server renders the shell, and the browser renders the list from the database.

- **The database is named from a SHA-256 of the user ID,** which the browser never receives. The next load deletes another account's database, or every one for a signed-out visitor.
- **Writes reread what they change.** Each sweep result and each local write applies in one `readwrite` transaction that rereads what it changes. An older service timestamp never replaces a newer one.
- **A sweep sends what the browser holds,** a map from each ID to its drift value. The service answers only what drifted, so an ID it no longer returns is deleted.
- **Tabs coordinate.** Each sweep runs under a Web Lock named for its part, so tabs run it once, and a `BroadcastChannel` tells the other tabs to reread.

The code lives in typed modules under `src/lib/client/`, injected into the page's controller.
