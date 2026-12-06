# Architecture

A-Novel's code lives in two GitHub organizations. [`a-novel`](https://github.com/a-novel) holds the product: the services behind it, the platforms people open, and the infrastructure that runs them. [`a-novel-kit`](https://github.com/a-novel-kit) holds what the product is built with: the libraries it depends on and the tooling that builds, tests and ships it. The product uses the kit, never the reverse. The kit releases on its own, and each product repository adopts a new kit version on purpose.

## A-Novel and Agora

**A-Novel** is the entity that owns the code. It spans both organizations and every service, platform, library and tool in them. **Agora** is the brand of the product family people use. Studio is its only product today, and Storyverse will join it.

Name Agora only in those products and in the copy their users read: pages, emails and the account. Everything else is A-Novel in prose, and `a-novel` in identifiers.

A few names predate this rule and keep Agora:

- the `agorastoryverse.com` Google Workspace domain;
- the `agorastoryverse` social handles;
- the `agora-storyverse` repository topic;
- the `agora` value of the `application` label in a-novel/infra, and the `agora` access policy its setup runbook creates.

## Repository kinds

Each repository is of one kind, and its kind sets its shape and its conventions.

| Kind           | Organization  | What it is                                                                                                                                  | Examples                                        |
| -------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Service        | `a-novel`     | A backend environment that owns one domain of the product, reached only through its API. [Services](./services) covers its anatomy.         | `service-authentication`, `service-json-keys`   |
| Platform       | `a-novel`     | A web application people open: one SvelteKit app whose server holds the session and calls the services. [Platforms](./platforms) covers it. | `platform-studio`, `platform-account`           |
| Infrastructure | `a-novel`     | Production, declared as code: every cloud resource the services and platforms run on. What its `master` holds is what runs.                 | `infra`                                         |
| Library        | `a-novel-kit` | Code that ships inside the product, shared by the repositories that depend on it.                                                           | `golib`, `nodelib`, `jwt`, `uikit`, `ui-assets` |
| Tooling        | `a-novel-kit` | What builds, tests and ships the product without becoming part of it.                                                                       | `stack`, `workflows`, `.github`                 |

Whether its code ships separates a library from tooling. A library's code reaches production through the repositories that depend on it. Tooling helps build the product and never becomes part of it. Tests belong to the product they cover, so they are not tooling.

A platform is one deployable app, more monolithic than a service: its screens, its state and its server ship together. A service splits into several programs around one domain.

A new service or platform starts from its template, `service-template` or `platform-template`, as [Create a repository](../sysadmins/create-repository) describes. Each template tracks the current conventions of its kind, so a convention change lands in the template too.

## Libraries

A **library** gives code that several repositories share one versioned, owned home. Its consumers depend on a released version instead of copying the code. A shared dependency is a shared liability, so the bar for an addition is high. An addition is generic, the same in every caller, and nothing upstream already does it well.

Each library's `CONTRIBUTING.md` sets the rest of its bar. [golib](https://github.com/a-novel-kit/golib/blob/master/CONTRIBUTING.md#the-bar-for-additions) takes generic glue from its first consumer, so services stop copying it. [nodelib](https://github.com/a-novel-kit/nodelib/blob/master/CONTRIBUTING.md#the-bar-for-additions) keeps a helper in its project until a second project needs it.

Code libraries come in two shapes:

- An **aggregated library** gathers many small, independent helpers under one repository: `golib` for Go, `nodelib` for JavaScript and TypeScript. Each helper is minor on its own, and the repository is their shared home.
- A **standalone library** is one piece with a broad API of its own, such as `jwt` or the design system `uikit`. It carries the obligations of a standalone package: its own documentation, its own coverage, and a versioning policy it keeps.

API breadth draws the line between the two. A helper stays in its aggregate until its API outgrows that home. It then **graduates** to its own repository, as `jwt` did.

`ui-assets` ships files rather than code: the brand logos that interfaces and documentation display.

## Tooling

The **[`a-novel` CLI](https://github.com/a-novel-kit/stack)** works on every repository the same way. It keeps the workspace in sync, tests and builds any repository, and runs the services on your machine. Its repository, the stack, also holds this guide.

The **reusable workflows** and **composite actions** of [`workflows`](https://github.com/a-novel-kit/workflows) hold the CI recipe every repository shares. A composite action bundles a few steps, and a reusable workflow a whole job. Repositories pin both to a released version, so an upgrade is a deliberate bump.

The **meta-repositories**, one `.github` per organization, hold each organization's shared policy and automation: its profile, its issue and pull request templates, its security policy, and the workflows that keep its board in step. They publish nothing, so their `master` is always the live version.

## Versions and releases

Every repository except the infrastructure and the meta-repositories ships **versions**: git tags that follow [semantic versioning](https://semver.org/). Each consumer records the exact version it builds with, in `go.mod`, a lockfile or a pinned `uses:` tag, so an upgrade is always a reviewable change. The infrastructure pins the release of each service and platform it deploys the same way.

A **release** is cut in CI by the repository's release workflow. The commits since the last release size it, and the workflow tags the version and publishes it. [Releases](../process/releases) covers who cuts one and how.

A change that spans repositories ships in **stages**. The dependency releases first, its consumers move to the released version, and the old path is removed last. [Versions](../process/versions) covers the mechanics.
