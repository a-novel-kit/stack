---
name: coordinate-landing
description: >
  Coordinate atomic landing, recovery, rollback, and release of a cross-repo Epic. Load whenever
  one Epic spans several repositories, including planning its landing saga.
---

# The landing saga

A feature that spans several repositories lands through a saga: the merge-gate lands an Epic's pull
requests together, the sweep detects and freezes a partial landing, a rollback compensates, and the
release train ships the result. This skill routes the agent through it; the human pages hold the
mechanics, and the `a-novel-kit/workflows` governance actions hold the ground truth.

## Read first

| When you                                                                       | Read                                                                                                                                |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| Plan an Epic's membership, label a member, explain a held or frozen PR         | [The board › Why an Epic lands whole](../../../docs/process/board.md#why-an-epic-lands-whole)                                       |
| Answer a red gate, a freeze, a pause, a stalled train or the kill switch       | [The board › When the board needs you](../../../docs/process/board.md#when-the-board-needs-you)                                     |
| Know how the sweep and the rollups work                                        | [The board › How the board keeps itself in step](../../../docs/process/board.md#how-the-board-keeps-itself-in-step)                 |
| Use the saga's terms (INV-1, snapshot, wave, grace window, receipt, blast cap) | [Halt or roll back an Epic › Terms](../../../docs/sysadmins/epics.md#terms)                                                         |
| Halt, pause, recover, roll back or release an Epic                             | [Halt or roll back an Epic](../../../docs/sysadmins/epics.md)                                                                       |
| Debug a merge group that sits pending                                          | [Halt or roll back an Epic › Deep dive: the merge queue](../../../docs/sysadmins/epics.md#deep-dive-the-merge-queue)                |
| Ship a cross-repo hotfix                                                       | [The board › Bugs and hotfixes](../../../docs/process/board.md#bugs-and-hotfixes)                                                   |
| Order a dependency and its consumers (they never share an Epic)                | [Versions › Order a cross-repository change](../../../docs/process/versions.md#order-a-cross-repository-change)                     |
| Stage a breaking change as expand and contract Epics                           | [The board › Ordering across repositories](../../../docs/process/board.md#ordering-across-repositories)                             |
| Recover a cross-repo change that went wrong (pins, tags, missed consumers)     | [Versions › When a cross-repository change goes wrong](../../../docs/process/versions.md#when-a-cross-repository-change-goes-wrong) |
| Check who may run each operator step                                           | [Roles and access › Gated runs](../../../docs/process/roles.md#gated-runs)                                                          |

Read the linked sections before acting; this skill holds only the agent-specific process.

## How the agent works the saga

- **Atomic landing is the north star.** Every mechanism enforces "an Epic's pull requests land
  together or not at all" ([INV-1](../../../docs/sysadmins/epics.md#terms)), or compensates for a
  violation. When a saga decision is unclear, ask which side of that rule it serves.
- **Check access before an operator step.**
  [Halt or roll back an Epic](../../../docs/sysadmins/epics.md) names the role that the halt, the
  pause, the rollback and the release each take. Run [check-access](../check-access/SKILL.md)
  first; a developer reports the incident to core instead of acting, and the agent hands the step
  over as a request to its holder. Fixing a stray so it re-enters the merge queue is ordinary pull
  request work and needs none of those roles.
- **Leave `epic:<N>` off the PRs you open**, as
  [Pull requests › Link the planning issues](../../../docs/process/pull-requests.md#link-the-planning-issues)
  describes, and ask a maintainer to apply it.
- **Recover forward before you roll back.** Propose the roll-forward first. A rollback is the last
  resort and always the human's dispatch, dry run first.
- **Explain, don't just report.** On a held or frozen PR, use `resolve-pr-feedback` to tell its
  author why it holds (waiting on its Epic's set, frozen by a partial landing) and what unblocks it.
- **Keep the vocabulary.** Use the terms of the human pages identically in code, PRs, issues and
  conversation.
- **The sweep is the floor.** When changing the governance actions, keep them level-triggered: the
  15-minute sweep re-derives every state from GitHub, so add no stateful shortcut, and fail toward
  holding.

## How this composes

```
plan-feature (creates the Epic + Task sub-issues)
   └─ implement-feature (per-repo branches, one PR per Task; a maintainer labels each epic:<N>)
        └─ THE SAGA: merge-gate lands the set atomically
             ├─ partial landing → freeze and roll forward, or epic-rollback (human-approved)
             ├─ manage-versions: dependency order, expand → contract, recovery
             └─ release-train releases the Epic's repos → archive
```
