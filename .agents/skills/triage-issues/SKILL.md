---
name: triage-issues
description: >
  Manually triage and groom a-novel/a-novel-kit issue boards: refine scope, priority, size, dates,
  and status. Use when asked to triage, groom, prioritize, or prepare planning.
---

# Triage and groom the issue set

Planning creates issues; grooming keeps them honest. This skill runs that recurring pass with the
operator, as a planning conversation rather than a batch job. `plan-feature` sets a ticket's fields
at creation; this pass keeps them true over time.

## Read first

| When you                                                        | Read                                                                                                                                                                             |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Run a pass: what a groomed board holds, and the steps           | [The board › Grooming the board](../../../docs/process/board.md#grooming-the-board)                                                                                              |
| Know the types, fields and their values                         | [The board › Shaping the work](../../../docs/process/board.md#shaping-the-work), [Planning an issue](../../../docs/process/board.md#planning-an-issue)                           |
| Check Stage numbers                                             | [The board › Ordering across repositories](../../../docs/process/board.md#ordering-across-repositories)                                                                          |
| Handle an `escalation` ticket or a parent closed with its child | [The board › When the board needs you](../../../docs/process/board.md#when-the-board-needs-you)                                                                                  |
| Know which statuses are yours to set                            | [The board › How the board keeps itself in step](../../../docs/process/board.md#how-the-board-keeps-itself-in-step)                                                              |
| Survey the boards, set fields and dates, verify an item         | [The board › Deep dive: the board from the command line](../../../docs/process/board.md#deep-dive-the-board-from-the-command-line)                                               |
| Check board write access and scopes                             | [The board › Access you need](../../../docs/process/board.md#access-you-need), [Roles and access](../../../docs/process/roles.md), then [check-access](../check-access/SKILL.md) |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Posture

- **Scope to the work in hand.** "Clean the board" means the milestone, or the single task, this
  session is already about, not every open item. Survey what that work touches, fix what drifted
  there, and leave the rest alone: an unrelated ticket belongs to someone else's pass, and reporting
  it is noise dressed as diligence. Sweep the whole board, and drain the whole Triage queue, only
  when the operator asks for that explicitly. In a scoped pass, an unrelated arrival in Triage is
  worth one line as a signal, not a detour.
- **Propose; the operator commits.** Propose field values and let the operator confirm, above all
  due dates, which are commitments. Use the `resolve-pr-feedback` issue-comment loop to ask and
  record decisions where useful.
- **Lead with priority.** A pass is judged by whether "what's next" is unambiguous afterwards.
- **Hand redesign back.** A draft whose size keeps growing, or whose approach no longer holds, goes
  back to `plan-feature`.
- **Survey with `gh`'s own `--jq`.** The box has no external `jq`; `gh ... --jq` runs the expression.
- **Never trust a scan for absence.** Confirm a "missing" or "archived" item with the GraphQL read
  of the issue's project items before reporting it.

## Report

Close the pass with a tight summary for the operator, and end it with the
[session recap table](../open-pull-request/references/handoff.md#close-with-a-session-recap-table-and-approval-command):
every issue that still needs the operator (decisions, due dates to commit, promotions pending) as a
row whose id is an inline link to the issue. Cover:

- The prioritised P0/P1 "what's next" list.
- What was triaged, re-prioritised and re-sized.
- Due dates set, on issues and milestones, and any the operator still needs to commit.
- Drafts promoted to Ready or closed.
- Anything still needing the operator's decision.

## How this composes

```
plan-feature (creates issues, sets fields at creation)
      │
      ▼
triage-issues (recurring manual pass: drain Triage · rank · size · date · refine drafts)
      │
      ├─ hands a draft back to plan-feature when it needs real (re)design
      ├─ uses resolve-pr-feedback's comment loop to ask and record operator decisions
      └─ feeds the P0/P1 "what's next" into implement-feature / manage-versions
```
