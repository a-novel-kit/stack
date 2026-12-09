---
name: plan-client-server-boundary
description: >
  Design client/server authority, validation, invariants, atomicity, retries, and workflows.
  Load with plan-feature for public API changes, moving client/server behavior, composing service
  calls, client-defined JSON, or long-running or paid operations.
---

# Plan client/server boundaries

This skill specializes `plan-feature`'s design phase with A-Novel's SSS/CEC rule (Simple Secure
Server, Composable Ergonomic Client) before an API, data model or work breakdown freezes.

## Read first

| When you                                           | Read                                                                                                                                                |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Need the principle and its foundations             | the [Client and server](../../../docs/architecture/client-server-boundary.md) introduction                                                          |
| Assign each responsibility to server or client     | [Who owns what](../../../docs/architecture/client-server-boundary.md#who-owns-what)                                                                 |
| Loosen a payload's schema, or keep it server-owned | [A stable envelope around an evolvable payload](../../../docs/architecture/client-server-boundary.md#a-stable-envelope-around-an-evolvable-payload) |
| Place one behavior                                 | [The placement test](../../../docs/architecture/client-server-boundary.md#the-placement-test)                                                       |
| Add server help for a failing composition          | [Escalation ladder](../../../docs/architecture/client-server-boundary.md#escalation-ladder)                                                         |
| Plan the whole boundary                            | [Plan the boundary](../../../docs/architecture/client-server-boundary.md#plan-the-boundary)                                                         |
| Write the planning issue's section                 | [Record the cut](../../../docs/architecture/client-server-boundary.md#record-the-cut)                                                               |
| Check a design against known traps                 | [Shortcuts to reject](../../../docs/architecture/client-server-boundary.md#shortcuts-to-reject)                                                     |
| Cite a source                                      | [Research basis](../../../docs/architecture/client-server-boundary.md#research-basis)                                                               |
| Place a platform's server work                     | [Rendering](../../../docs/architecture/platforms.md#rendering) on the platforms page                                                                |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Process

1. Load `plan-feature` first, and apply the principle before freezing an API, data model or work
   breakdown.
2. Walk the page's seven planning steps on the draft.
3. Explain the boundary and its tradeoffs in the local draft handoff, in language the developer can
   assess.
4. After draft agreement, record them in the planning issue with the
   [Record the cut](../../../docs/architecture/client-server-boundary.md#record-the-cut) section,
   before formal decomposition by repository. Keep specialist decisions the developer cannot resolve
   open in that issue's discussion.
