---
name: prefer-small-solutions
description: >
  Choose the smallest complete solution for all code planning, implementation, changes, and review.
  Simplify the affected path while preserving architecture, contracts, and meaningful tests.
---

# Prefer small solutions

Choose the shortest clear, idiomatic implementation that fully meets the required behavior and the
project's constraints, judged over the whole affected path. The developer guide's Simplicity page
holds the rule, the ladder, the performance traps and the proof a simplification owes.

## Read first

| When you                                                 | Read                                                                                                                              |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Plan, write or review any change                         | [Simplicity: Count instructions, not lines](../../../docs/practices/simplicity.md#count-instructions-not-lines)                   |
| Start on a task, a bug or a shared invariant             | [Simplicity: Know the contract first](../../../docs/practices/simplicity.md#know-the-contract-first)                              |
| Choose among solutions                                   | [Simplicity: Walk the ladder](../../../docs/practices/simplicity.md#walk-the-ladder)                                              |
| Write or restructure code                                | [Simplicity: Shape code for a scanning reader](../../../docs/practices/simplicity.md#shape-code-for-a-scanning-reader)            |
| Touch code whose input size our own code does not fix    | [Simplicity: Keep simple code fast](../../../docs/practices/simplicity.md#keep-simple-code-fast), then the language page it links |
| Delete or replace logic, trim tests, or accept a ceiling | [Simplicity: Prove a simplification](../../../docs/practices/simplicity.md#prove-a-simplification)                                |
| Finish a change                                          | [Simplicity: Finish with a subtraction pass](../../../docs/practices/simplicity.md#finish-with-a-subtraction-pass)                |
| Add, replace or weigh a dependency                       | [choose-dependency](../choose-dependency/SKILL.md)                                                                                |

Read the linked sections before acting; this skill holds only the agent-specific process.

## How you apply it

- Load this skill before planning, writing, changing or reviewing code, and keep its decision rule
  active through implementation and final review. Load [develop-feature](../develop-feature/SKILL.md)
  for stage timing.
- This skill chooses among the solutions the applicable architecture, language, dependency,
  documentation and testing skills allow. Their constraints stay binding.
- Keep the contract check brief for a small edit. Route a decision that warrants it to
  [plan-feature](../plan-feature/SKILL.md).
- Walk the ladder silently. A routine edit needs no extra plan, approval or narrated ladder.
- When the smallest solution drops requested behavior, propose the scope change to the developer
  instead of shipping the smaller interpretation.
- In your report or PR, explain retained complexity only when the tradeoff matters to review. Never
  score the result in lines or claim savings against an implementation nobody built.

## Maintaining this guidance

When changing this skill or its loading routes, use [the evaluation scenarios](references/evaluation.md)
to check behavior and policy preservation. The adapted Ponytail material, its source revision and its
license notice live together in [Simplicity: Credits](../../../docs/practices/simplicity.md#credits);
change them there, as a reviewed edit.
