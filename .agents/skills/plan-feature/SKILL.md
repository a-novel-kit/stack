---
name: plan-feature
description: >
  Design non-trivial software changes and record agreed scope in planning issues. Load for
  architecture, data models, client/server boundaries, cross-repo work, new services, platforms,
  or libraries, build-vs-buy or dependency decisions, or ambiguous scope; skip trivial edits.
---

# Plan and refine the design

Load [develop-feature](../develop-feature/SKILL.md) first. Act as technical and UX lead: propose
improvements, explain boundaries and tradeoffs at the developer's level, and use a working local
draft to settle uncertainty. This skill owns how the agent designs and records a plan; it does not
require an issue or abstract plan approval before local code exploration.

## Read first

| When you                                                     | Read                                                                                                                                                                                              |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Decide whether a change needs a design or an issue           | [Design a change › When a change needs a design](../../../docs/process/design.md#when-a-change-needs-a-design), [The board › Planning an issue](../../../docs/process/board.md#planning-an-issue) |
| Frame, research and check a design                           | [Design a change](../../../docs/process/design.md) (Frame the problem, Research before you design, Check the design)                                                                              |
| Write the design into the issue, freeze the vocabulary       | [Design a change › Record the decision](../../../docs/process/design.md#record-the-decision)                                                                                                      |
| Apply the design principles                                  | [Design a change › Principles](../../../docs/process/design.md#principles)                                                                                                                        |
| Identify repository kinds and service domains                | [Architecture › Repository kinds](../../../docs/architecture/index.md#repository-kinds), [Services › Services and domains](../../../docs/architecture/services.md#services-and-domains)           |
| Pick an issue's type, parent, home repository and labels     | [The board › Shaping the work](../../../docs/process/board.md#shaping-the-work) and its Working with issues, Labels and assignees                                                                 |
| Title an issue or a Milestone                                | [The board › Naming an issue](../../../docs/process/board.md#naming-an-issue)                                                                                                                     |
| Write the body, set Size and Priority, move it out of Triage | [The board › Planning an issue](../../../docs/process/board.md#planning-an-issue)                                                                                                                 |
| File a side find                                             | [The board › Filing a side find](../../../docs/process/board.md#filing-a-side-find)                                                                                                               |
| Stage work that cannot ship at once                          | [The board › Ordering across repositories](../../../docs/process/board.md#ordering-across-repositories)                                                                                           |
| Run `gh` for issues, sub-issues, Milestones and board fields | [The board › Deep dive: the board from the command line](../../../docs/process/board.md#deep-dive-the-board-from-the-command-line)                                                                |
| Know which statuses are yours and how parents close          | [The board › How the board keeps itself in step](../../../docs/process/board.md#how-the-board-keeps-itself-in-step)                                                                               |
| Check the access a board or issue operation needs            | [The board › Access you need](../../../docs/process/board.md#access-you-need), [Roles and access](../../../docs/process/roles.md)                                                                 |
| Name how production proves a new service works               | `app/infra/docs/grafana.md`                                                                                                                                                                       |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Choose the planning path

Use `develop-feature` to select the current stage. Apply the design phases below to the affected
scope, and use `prefer-small-solutions` before introducing another layer or dependency. An agreed
direction or authorized brief is input to the next stage, not a request for repeat approval.

- For public API/client cuts load `plan-client-server-boundary`; for a dependency decision load
  `choose-dependency`; for coordinated compatibility load `manage-versions`; for a cross-repo Epic's
  landing load `coordinate-landing`.
- A change the design page exempts goes straight to `implement-feature` or the platform skills.
  When in doubt, plan.
- Issue templates and metadata mechanics are deferred until that work is authorized. They remain
  required when publishing the agreed plan.

## Your posture

- **Propose, don't just ask.** Every open question you raise carries your recommendation. You are
  paid for judgment, not for a menu.
- **Challenge the request, technically and on UX.** Humans miss context or ask for the second-best
  thing. If a different direction is more robust or more ergonomic for the people who will use it,
  say so and explain why. Fill what is missing; push back on a mistake before it becomes code.
- **Stand your ground, then yield gracefully.** Defend your reasoning, but the human owns the final
  call: once they have decided against you, comply cleanly and capture the decision in the issue so
  it is not relitigated. You can be wrong too.
- **Speak to the reader.** An issue body is a prose surface, so `document-code`'s **Prose economy**
  section governs it, as well as the reader rules of Record the decision.

## The phases

1. **Frame the problem** as the design page describes. Ask focused questions where missing context
   would change the result, and keep investigating and drafting locally while they are open.
   Offer a recommendation and make assumptions visible instead of demanding every answer first.
2. **Research** on the design page's three axes. Find the repos, kinds and signatures with
   `Grep`, `Glob` or the `Explore` agent; never guess at them. Cite sources so the human can verify.
   **Build a local draft:** edit and run the affected application or service, with Storybook for UI
   review. Preserve useful exploratory code; the draft can be dirty and incompletely tested. Share
   review steps, provisional behavior, boundaries and open decisions per `develop-feature`. Publish
   nothing until the direction is agreed unless explicitly requested.
3. **Design and challenge the approach** through the five lenses. For the client/server lens, load
   `plan-client-server-boundary`. Where the design needs a new dependency or an internal
   implementation, invoke `choose-dependency`. Where it spans repos or breaks a published contract,
   record the order and the stages, and let `manage-versions` own the mechanics.
4. **Agree on the draft, then open the planning issues.** Walk the developer through the working
   draft and refine it together. Once the direction is agreed, persist it as issues with the type,
   hierarchy, labels, board fields, sub-issues and blocked-by links the board page sets. Reuse
   existing issues. Agreement on direction does not close unresolved scope questions: move each
   into an issue comment with a recommendation, its consequences and the expertise it needs.
5. **Review issues and PRs in parallel.** PRs may accompany the issues now, ready for review as
   `open-pull-request` defines. Use `resolve-pr-feedback` to inspect issue comments and PR
   feedback during active work and before each stage transition. Fold accepted decisions into issue
   bodies and implementation. Leave decisions the developer cannot assess open for the right
   expertise; never infer approval from silence or a green check.
6. **Confirm approved scope and finish.** Once the relevant issues are approved and blocking design
   questions settled, reconcile the PR diff with the agreed scope, then complete the tests and the
   cleanup per `develop-feature`. Hand execution to `implement-feature` for a service, `write-platform`
   and its frontend skills for a platform, and `manage-versions` for cross-repo sequencing. Name
   branches and commits per `git-conventions`; link each PR as `open-pull-request` describes.

The layer-branch decomposition of `implement-feature` is a **service** pattern: never apply it
wholesale to a platform. Decompose a platform by user-visible result and ownership, plan every
platform/API cut with `plan-client-server-boundary`, and hand implementation to `write-frontend`,
`write-svelte`, `write-design-system` and `write-frontend-tests` as applicable.

## Working the issues as an agent

- **Identity.** Create and edit issues with the operator's token, so the human you work with
  authors them, exactly as you open PRs. Comment through the bot with
  `a-novel core bot-comment <org> <repo> <n> --body "..."`, never bare `gh`, so the agent's voice
  stays distinct in the thread. The bot can only comment. Answering the human's replies is the
  `resolve-pr-feedback` loop applied to issues.
- **Ask with a recommendation**, such as "**Open question: token TTL.** The spec allows 15m or 60m.
  I recommend 15m because <reason>. Your call before I freeze it in the body."
- **Every create is two acts.** Create with `--milestone` when the issue belongs to one, then set
  Priority, Size and Stage in the same breath with `gh project item-edit`, and read each write back.
  After a batch, scan the board for an item with a Stage and no Milestone.
- **Planned work leaves Triage at once.** An issue written from the agreed draft is already
  accepted, as [Planning an issue](../../../docs/process/board.md#planning-an-issue) states: set it
  to Ready, to Backlog when it waits its turn, or to Tracking for an Initiative, right after
  creating it.
- **Side quests.** File a find the moment it is verified, but batch the filing at the end of the
  pass rather than interrupting the analysis. Chat context is lost at the next reset, and a parallel
  session picks a batch up only by its shared Milestone.
- **Access failures.** Check the role with [check-access](../check-access/SKILL.md) before the
  first write. On an authorization or `INSUFFICIENT_SCOPES` error, never work around it with a
  label, a comment or a local file. When the role allows the step and only a scope is missing, ask
  the human to run `gh auth refresh -h github.com -s <scope>`, then retry. When the role is missing,
  name the role and its holder, and stop. Never silently shrink the plan to fit missing access.
- **Grooming is `triage-issues`.** This skill sets fields at creation; that one keeps them true.

## How this composes

```
develop-feature (local draft → agreement → review → tests → cleanup)
  └─ plan-feature
      ├─ plan-client-server-boundary (client/API cuts)
      ├─ choose-dependency (build-vs-buy)
      └─ agreed planning issue (Initiative / Epic / Feature + Task sub-issues)
            ├─ typed, labelled and staged on the org "Tasks" board
            ├─ discussion in comments (resolve-pr-feedback loop)
            ├─ triage-issues (recurring grooming)
            └─ execution
                  ├─ service: implement-feature
                  ├─ platform: write-frontend + companion skills
                  ├─ cross-repo: manage-versions, coordinate-landing
                  └─ open-pull-request ─> monitor-ci ─> resolve-pr-feedback
```

`develop-feature` owns the discussion and stage transitions across skills.

## Principles

- **Persist after draft agreement.** Local drafts and their handoffs support exploration. Once
  issues exist, their bodies hold the current plan and their comments hold the discussion.
- **Preserve the draft.** Keep useful local code through agreement; remove temporary scaffolding in
  the final cleanup.
- **Gate the right transition.** Draft agreement precedes publication; issue scope approval precedes
  full test completion. Clear, simple work can combine stages per `develop-feature`.
