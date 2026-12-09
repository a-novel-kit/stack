---
name: implement-feature
description: >
  Implement backend service endpoints, schemas, business logic, and clients through layered
  branches. Use for service execution; frontend platforms use write-platform.
---

# Feature Implementation Workflow

Backend service layer decomposition and execution, within the lifecycle
[develop-feature](../develop-feature/SKILL.md) owns: draft locally, agree on the direction, review
issues and PRs, complete tests for approved scope, then tighten the code. Use `plan-feature`
alongside a non-trivial draft, and create its planning issues after draft agreement. Frontend
platforms use `write-platform` with `write-frontend` instead.

## Read first

| When you                                                     | Read                                                                                                                                                                                                                                              |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Read the code before planning                                | [Read before you change](../../../docs/practices/go-services.md#read-before-you-change)                                                                                                                                                           |
| Assess which layers change, and whether a change is breaking | [Find the layers a change touches](../../../docs/practices/go-services.md#find-the-layers-a-change-touches), [What breaks a caller](../../../docs/practices/api-contracts.md#what-breaks-a-caller), [Versions](../../../docs/process/versions.md) |
| Split published work into branches                           | [Split the work into layer branches](../../../docs/practices/go-services.md#split-the-work-into-layer-branches)                                                                                                                                   |
| Regenerate code after a proto or interface change            | [Commit generated code with its cause](../../../docs/practices/go-services.md#commit-generated-code-with-its-cause)                                                                                                                               |
| Test a stack of layer branches                               | [Test a stack of branches](../../../docs/practices/go-services.md#test-a-stack-of-branches), [Test and build](../../../docs/cli/test-build.md)                                                                                                    |
| Change a branch that already has children                    | [Change an earlier branch](../../../docs/practices/go-services.md#change-an-earlier-branch)                                                                                                                                                       |
| Map a request to its layers                                  | [Quick triage](../../../docs/practices/go-services.md#quick-triage)                                                                                                                                                                               |
| Split work into Tasks, or land a Task of an Epic             | [The board](../../../docs/process/board.md)                                                                                                                                                                                                       |
| Prune the stack you allocated                                | [Parallel stacks](../../../docs/cli/stacks.md)                                                                                                                                                                                                    |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Before writing any code

- **Check the workspace is yours.** Follow `git-conventions` for a fresh, isolated checkout when
  starting new work. Preserve and resume your own draft even when its tree is dirty. Never build on
  or discard another contributor's uncommitted work.
- **Lead the exploration.** Follow `develop-feature` to propose a concrete solution, explain
  boundaries at the developer's level, and ask focused questions while continuing independent
  work.
- **Read the code that will change.** Use Grep and Glob when you are unsure which files are
  involved. A plan built on assumed file locations or signatures wastes the developer's review
  time.

## Plan

Flag every breaking change to the developer, and get explicit approval before a removal. Present
the proposed branch split, the breaking changes and any omitted layers when recording the agreed
draft as issues. Do not require branch decomposition or repeated approvals before exploring
locally. Existing agreement authorizes execution within scope; keep new material decisions open for
discussion. Small, clear changes can use a single branch and the shorter development path.

A later layer whose contract is settled can be written in parallel, in a sibling worktree or with
a subagent.

## Implement each branch

Load the skill for each layer the branch touches:

| Layer                                 | Skill                |
| ------------------------------------- | -------------------- |
| Schema / SQL                          | `write-sql`          |
| Proto                                 | `write-proto`        |
| DAO, core, handlers, lib, cmd, pkg/go | `write-go-service`   |
| Tests (Go, all layers)                | `write-go-tests`     |
| OpenAPI / docs                        | `write-openapi`      |
| pkg/js (JS/TS client + tests)         | `write-js-package`   |
| Dockerfiles                           | `write-dockerfiles`  |
| Shell scripts                         | `write-bash-scripts` |
| Git operations                        | `git-conventions`    |

- **Only change what the feature requires.** Keep implementation and final simplification within
  the agreed behavior and affected path. Removing draft scaffolding or redundant code belongs to
  this change; record unrelated refactoring as separate work without expanding the scope.
- **Test for the stage.** During drafting and issue review, run focused checks and add only the
  tests that validate a bug, a risky invariant or an uncertain design. After issue scope approval,
  complete the regression coverage with `write-go-tests` or `write-js-package`, then run the
  affected suites with `use-a-novel-cli`. A PR under review may still await the planned coverage;
  say so explicitly. Never disable an existing check or mark failing work done.
- **Hand the developer a review path.** Run the changed service locally and give concrete steps,
  expected results, limits and open decisions.
- **Commit** per `git-conventions`: each branch lands as one signed commit, with its tests and
  generated files.

## Tighten and hand off

Apply `develop-feature`'s mandatory final cleanup and `prefer-small-solutions` across the complete
affected path, and re-run the checks the cleanup affects. Report scope, verification, decisions,
limitations and review guidance. Publish with `open-pull-request` at the appropriate stage, linking
each PR to its Task, Epic and milestone, and check issues and PRs with `resolve-pr-feedback`.
Continue agreed work without a new approval for every branch; discuss material scope or design
changes before depending on them.

## Give the workspace back

Once every branch is reviewed and approved, the last one included, prune the stack you allocated
before writing code. Approval is the trigger, not a green pipeline, since a stack rebuilt to answer
one comment costs more than one kept a few hours longer. Skip it when you worked in the default
stack, which is the workspace.

With each branch pushed, switch each checkout you branched back to its default branch, then run
`a-novel core stacks prune <name> -y`. A refusal names work that exists nowhere else: push it or
ask, and never pass `--force`.

## Landing a Task of an Epic

[The board](../../../docs/process/board.md) holds the Task and Epic rules and how an Epic lands
whole; `coordinate-landing` owns the full saga. What the agent does differently:

- **Open the pull request without the `epic:<N>` label** and ask a maintainer to apply it, as
  `coordinate-landing` describes. The Tracking section `open-pull-request` describes links the PR
  to its Epic.
- **Mark a member ready** as soon as anyone other than you should look at it, as
  `open-pull-request` defines.
- **A red `merge-gate`** most often waits on a sibling. Read its summary, which names what it waits
  on, before assuming your branch is at fault.
- **A red `epic-freeze`** means the Epic landed partially. Never re-run the check hoping for green,
  and never re-enable auto-merge by hand.
- **Rolling back a landed Epic** is a `coordinate-landing` conversation with the developer, never
  something to attempt from here.
