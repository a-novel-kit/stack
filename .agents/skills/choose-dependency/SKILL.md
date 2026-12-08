---
name: choose-dependency
description: >
  Choose stdlib, existing packages, a new dependency, or an internal implementation. Use for
  build-vs-buy decisions, package additions, replacements, or comparisons.
---

# Choosing a dependency

Decide whether a need takes the standard library, a package already in use, a new dependency or
our own code, and record why. The developer guide holds the rule, the ladder, the criteria and the
policies; this skill holds how you research and report.

## Read first

| When you                                                              | Read                                                                                                                                   |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Weigh adding, reusing or building                                     | [Choosing dependencies: Import rarely, and broadly](../../../docs/practices/choosing-dependencies.md#import-rarely-and-broadly)        |
| Walk the decision                                                     | [Choosing dependencies: Walk the decision ladder](../../../docs/practices/choosing-dependencies.md#walk-the-decision-ladder)           |
| Compare candidates                                                    | [Choosing dependencies: Evaluate candidates](../../../docs/practices/choosing-dependencies.md#evaluate-candidates)                     |
| Research a candidate                                                  | [Choosing dependencies: Research from primary sources](../../../docs/practices/choosing-dependencies.md#research-from-primary-sources) |
| Check pins, tool modules, Actions, the kit bar and the manifest label | [Choosing dependencies: Policies that apply](../../../docs/practices/choosing-dependencies.md#policies-that-apply)                     |
| Write the recommendation                                              | [Choosing dependencies: Record the decision](../../../docs/practices/choosing-dependencies.md#record-the-decision)                     |
| Depend on another A-Novel repository                                  | [manage-versions](../manage-versions/SKILL.md)                                                                                         |
| Decide whether a Go helper belongs in `golib`                         | [write-go-kit](../write-go-kit/SKILL.md)                                                                                               |

Read the linked sections before acting; this skill holds only the agent-specific process.

## How you decide

- Check first whether the work can disappear, with [prefer-small-solutions](../prefer-small-solutions/SKILL.md).
- Never decide from memory. Search the web and read primary sources, and note them in the plan so
  the developer can verify the call.
- Keep research proportional: a documented capability already installed needs no survey, while an
  added or replaced dependency always gets the candidate evaluation.
- Record the recommendation in the planning issue's **Proposed approach**
  ([plan-feature](../plan-feature/SKILL.md)), never in a second decision document.
- Never add `allow-dependency-change` yourself: it records the reviewer's acknowledgement.
