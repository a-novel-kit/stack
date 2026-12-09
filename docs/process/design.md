# Design a change

A design settles the decisions a change cannot get wrong cheaply: its boundaries, its data, its contracts and the order it ships in. It takes minutes for a small change and days for a new service, and it always costs less than building the wrong thing. The result lives in the planning issue, where reviewers and later readers find it, as [The board](./board#planning-an-issue) describes.

## When a change needs a design

Design first when any of these holds:

- The change spans more than one repository, or needs a dependency that is not released yet.
- It introduces a service, a platform, a library or a new layer.
- It changes an architecture, a data model or a public contract.
- It adds a dependency, or weighs building something against adopting it.
- It migrates or re-architects existing code.
- It is ambiguous or broad, such as "improve X", or you still have open questions.

A small, unambiguous edit to one repository with obvious steps needs no design, and a typo or a one-line fix needs no issue either. When in doubt, design: a short plan costs minutes, and building the wrong thing costs the whole change plus the rework.

## Frame the problem

State the goal in one or two plain sentences: what outcome, and why it matters. Then draw the scope's boundaries, what the change covers and what it leaves out. Ask the questions whose answers would change the result, and say what you assume while they are open, so a reader can correct you.

## Research before you design

Cover three sources before you commit to an approach. Skip one only when it cannot apply, and say why. Cite what you relied on, so a reviewer can check it.

1. **How the world solves it.** Read the official documentation and specifications first. Then read how established projects and standards bodies handle the same problem: their code, their design documents, their engineering write-ups. Prefer recent, primary sources. Default to the established standard, since it is proven, familiar to contributors and cheaper to maintain. Depart from it only with a written reason, and derive the departure from the standard itself, as the services' few macro-services derive from service-oriented design.
2. **How our code handles it.** Read the production code and the tests of every layer the change could touch. The tests document the contract. When existing code already solves part of the problem, extend its pattern rather than adding a second way to do the same thing. Name the repositories involved and their [kinds](/architecture/#repository-kinds), since conventions differ by kind.
3. **What we already have.** List the internal packages and the third-party libraries already imported that could do part of the work, and read their documentation in depth. A capability a dependency already offers saves code and surface to maintain. A new dependency is its own decision, as [Choosing dependencies](/practices/choosing-dependencies) describes.

## Check the design

Weigh the approach through five lenses, every time:

- **Secure by design.** Trust boundaries, authentication and authorization, input validation, secrets, blast radius and failure modes. Security is a property of the design, not a later pass.
- **Client and server.** Keep protected, authoritative and invariant-preserving operations on the server, and product workflow in the client. [Client and server](/architecture/client-server-boundary) holds the rules.
- **Efficient.** Spend complexity and resources where the need is, and no more.
- **Maintainable.** The next person understands it, it fits the existing patterns, and it is the simplest thing that fully works, as [Simplicity](/practices/simplicity) describes.
- **Fit for its users.** Decide who it serves. A casual user needs the common case effortless and accessible, and a power user accepts depth. Usually both hold: make the common case prominent and disclose the advanced options progressively. For a service, the users include the developers who call it, so the API's ergonomics count too. A technically elegant feature that does not fit how people work is the wrong feature.

A new service or platform, or a change to what one stores or promises, also names how production proves it works: the numbers its Grafana tab shows, and the promises that need an alert. Infra's [Grafana coverage guide](https://github.com/a-novel/infra/blob/master/docs/grafana.md) shows what to add.

## Record the decision

The issue body holds the agreed design, in the **Proposed approach** of the Task form. Write it for a busy reader, sometimes non-technical: the decision first, concrete, with every term defined.

- **The approach.** What you build, and how it fares through the five lenses.
- **The alternatives.** Each option you weighed, prior art included, and why you set it aside. That record is half the value of a design. The debate itself happens in comments, and the body keeps only its outcome.
- **The vocabulary.** A short glossary of the domain's core terms.
- **The order.** The repositories touched, their dependency order, and whether the change ships in stages, as [Versions](./versions) describes. It goes in the form's own **Cross-repo & rollout** field.

The vocabulary is a contract. Name each core concept deliberately and early, with terms that do not overlap: one name per thing, and never one word for two things. Once a name is in the issue, use it the same way in code, API, schema, database, documentation and conversation. A reused name is a future bug. When a name proves wrong, rename it everywhere in one deliberate pass, so two names for one thing never coexist.

## Principles

- **Justify every recommendation.** State its reason. "Best practice" is not one.
- **Research before you assert.** Read the code and trusted sources, and cite them.
- **Adopt proven standards, and surpass weak instances.** A specific earlier implementation, ours or someone else's, shows what was tried, not what to copy. Name its flaws and aim past them.
- **Keep servers stateless.** A design that keeps memory between requests names the need that requires it, as [Keep servers stateless](/architecture/services#keep-servers-stateless) explains.
- **Cut on results, not activities.** A domain, an Epic or a module ends where ownership of a result changes hands, as [Services and domains](/architecture/services#services-and-domains) explains.
- **Stage what cannot ship at once.** Prefer delivery in one step. When the deployment forces incompatible steps, ship a backward-compatible stage first and a cleanup stage later, each its own Epic, as [The board](./board#ordering-across-repositories) describes.
