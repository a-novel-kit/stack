# Simplicity

Build the smallest complete solution: the shortest clear, idiomatic code that fully meets the required behavior and the project's constraints. Small code is cheaper to review, to change and to trust. Complete means nothing required is dropped to get there, so architecture, contracts, security, error handling, observability, accessibility, compatibility, performance and meaningful tests stay binding. Simplicity picks among the solutions those rules allow.

## Count instructions, not lines

Measure a solution by the distinct instructions a reader holds at once. A repetitive structure, a table read at a glance or an established pattern costs little, even when long. A short function chaining many different operations costs much. A plain error check, a short pipe chain, or one call taking an object literal is one instruction, even across several lines. Custom error handling, a flag threaded through branches, or three unrelated statements packed together are several.

Judge the whole affected path, not one function: callers, adapters, state, configuration, tests, dependency glue and operations. A simplification wins by removing instructions. Moving complexity to another file, compressing the layout, merging unrelated logic or dropping a requirement removes none.

## Know the contract first

Read the task, the code it touches and its tests before you pick a shortcut. Name the required behavior, the failure cases, who owns each piece of data, and the versions the project supports. Trace the affected path through its callers, the data's owner, its transformations and its outputs. A small edit needs a few minutes of this; a larger decision goes through [design](/process/design).

For a bug, search every caller of the operation you change and trace the failing value to its owner. Check the sibling paths that rely on the same invariant: a transfer and a withdrawal that share one debit operation share its overdraft check. Repair the boundary that owns a shared invariant. Moving one caller's policy into a shared helper only to save lines spreads it to callers that never wanted it. The regression test shows the original failure and the sibling's behavior too.

## Walk the ladder

Try these options in order. An option qualifies only when it meets the same contract and the project's constraints. Stop at the first that does, and look further only when another option could change the choice.

1. **Remove the work.** A derived value, a stronger invariant or an existing operation can make a proposed state, transformation, round trip or branch unnecessary. Leave out extension points nobody asked for. Keep every behavior that was explicitly requested: propose a smaller scope instead of quietly shipping one.
2. **Reuse what exists.** Search the codebase, the shared libraries, and the framework and dependencies already in use. Prefer the project's abstraction when it owns a contract or a policy that a direct platform call would bypass.
3. **Use standard or native behavior.** Check the language, the standard library, the framework and the supported platform before writing machinery of your own. Verify an unfamiliar API against the supported versions, and compare its semantics, not only its happy path. A thin helper over the native types, such as `chi` routing plain `net/http` handlers, counts as native.
4. **Settle a real dependency decision.** Adding or replacing a package follows [Choosing dependencies](/practices/choosing-dependencies). A tiny stable helper may belong in the code, and a mature subsystem may justify a vetted library. Count integration, operations and upkeep in the cost.
5. **Write the direct implementation.** Use native data structures, expressive types and idiomatic control flow. Add a helper, wrapper, interface or abstraction when it owns an invariant, removes meaningful repetition or serves a required boundary. Local repetition can beat an abstraction that joins unrelated cases. A single implementation does not by itself make an interface unnecessary.

When two options qualify, take the one with the least total upkeep.

When a published specification defines the behavior, such as an RFC, a WHATWG or W3C standard, or OpenID Connect, implement every requirement it states. Name the section in the nearest doc comment, and record any deliberate deviation with its reason.

## Shape code for a scanning reader

The reader holds little context but plans well. They scan blocks and known structures, then dig into the one place they came for. Shape every change for that path. These rules are soft: behavior, security and performance win every conflict.

- **Reuse known structures.** A table, a table-driven test, or a layer in the codebase's established shape reads at a glance, even when long. Follow the existing shape before inventing one.
- **Separate small blocks with blank lines.** Give each block one job. The blank lines let the eye jump between blocks, so a reader scans dozens of lines and stops only where needed.
- **Keep indentation shallow.** Each level makes the reader track back to the enclosing loop or branch. Use guard clauses, an early `return` or `continue`, and a named function for a long loop body.
- **Push required complexity down.** An entry point reads as an overview of named steps. The tricky algorithm, the edge cases and the optimization live in a leaf function the reader opens only when needed. The complexity stays the same, and the reader's main path clears.
- **Inline a pass-through wrapper.** A function that only calls another one, renames it, or relabels its error adds a frame to every stack trace and a hop to every reading. Make the call where it is used. Keep a helper when it owns an invariant, a policy, or a multi-step body repeated across callers.

## Keep simple code fast

Short code can hide a cost that grows with its input. Check these patterns whenever our own code does not fix the input's size, in new code and in code you touch. Fix a trap that costs something on realistic input, and leave an unmeasured micro-gain alone when it costs readability.

- **Recursion.** Each call adds a stack frame. Go and V8 never remove tail calls, and code cannot count on any engine doing so. Depth that comes from input can exhaust the stack: nested JSON, a file tree, a user-built outline, a dependency graph. Recursive closures also keep every enclosing scope alive until the deepest call returns. Write a loop over an explicit stack (depth-first) or queue (breadth-first); it costs one slice and reads as plainly. Keep recursion only when the depth comes from data we author and stays small, such as our own package tree or type nesting in a lint script.
- **Loop-invariant work inside a loop.** Compiling a regexp or template, building a formatter, client or schema, and parsing a constant belong before the loop, or at package or module level.
- **Work repeated on every read.** A getter or accessor that derives, clones or formats a value repeats that work for every reader. Derive the value once, when its inputs change.
- **A lookup inside a loop.** `slices.Contains`, `includes`, `find` or `indexOf` over a second collection makes the loop O(n·m). Build a map or `Set` once, before the loop.
- **A copy inside a loop.** Spreading an accumulator (`{ ...acc, [key]: value }`) or appending to a Go string with `+=` rebuilds the whole value on every turn, which is O(n²). Mutate a local accumulator or use a builder.
- **An intermediate collection.** A list built only to be joined, encoded or walked once is allocated, grown, and then copied again into the real result. Write into the final destination instead: a string builder, the response writer, a streaming encoder.
- **A round trip per item.** One query, API call or command per element, or per tick of a poll loop, is the N+1 pattern. Batch the call, join the query, or fetch the list once. Two parallel steps of one request that ask a backend the same question are the same trap: share the answer.
- **Serial waits on independent work.** Awaiting independent calls one by one adds up their latencies. Run them concurrently with a bound when ordering and rate limits allow. Serial work inside one fixed timeout also makes the last calls fail first.
- **A resource left unread.** An early return that abandons an HTTP body, a pipe or a stream keeps its connection, file descriptor or writer goroutine alive. Release it on every path, error paths included.
- **A lock held across I/O.** Every caller then waits for the slowest network or disk call. Do the I/O outside the lock, then swap its result in under a short one.
- **Unbounded growth.** A cache, map, buffer, slice or queue fed by requests or input needs a size or age bound. A multi-row query needs a `LIMIT`. A read of an untrusted body needs a size limit.
- **Work that outlives its owner.** A goroutine, timer, ticker, listener, observer, interval or subscription needs an exit tied to its owner's lifetime. Server module state shared by every request must not grow per request.

Weigh each trap by how often the code runs. A package-level value, a constant table, or setup that runs once at startup keeps its clearest form, such as a join or a format call: its cost is paid once, its upkeep on every read. The builder, the preallocation and the streaming write belong in code that runs per request, per item or per render.

Each language adds traps of its own: [Go](/practices/go), [SQL](/practices/sql), [browser code](/practices/frontend), [Svelte](/practices/svelte), [platforms](/architecture/platforms), [Bash](/practices/bash) and [workflows](/practices/workflows).

## Prove a simplification

Before you delete or replace logic, name the invariant or the existing capability that makes it redundant. Preserve the evaluation order, mutations, absence semantics, errors, resource use and public behavior. Keep validation at trust boundaries. Keep one authoritative representation of each fact where the contract allows it.

A shorter replacement still owes the whole contract:

- A native control still meets the agreed interaction, browser support, accessibility, localization and design-system contract.
- A database constraint can enforce an invariant, but it replaces neither authorization nor the application's public error contract.
- A shorter cache primitive still needs the required expiry, invalidation and concurrency behavior.

Keep the tests that show behavior and catch regressions. Use focused cases and the existing fixtures. Trim scaffolding only while every meaningful assertion and the required coverage remain, and never weaken a test so a shorter implementation passes. Test depth follows risk and contracts, not the number of production lines: a one-line security check still deserves its test.

When a deliberate simplification has a real ceiling, write down the assumption, its consequence and the signal that calls for a revisit. Put it in the existing plan or the nearest useful code comment, never in a separate ledger of shortcuts. Record the tradeoffs that matter, not a justification for every ordinary choice.

## Finish with a subtraction pass

Read the complete diff once before you ask for review. Ask whether each added step, stored value, conversion, helper, dependency or fixture can go without losing behavior or clarity. Remove the code this change made obsolete. Keep the cleanup inside the change's scope, run the affected checks, and stop when another cut would hide intent, break a constraint or grow the task.

In the pull request, explain retained complexity only when the tradeoff matters to the review. Never score the result in lines, or claim savings against an implementation nobody built.

## Credits

The ladder, the inspection of callers, and the record of a shortcut's limit and revisit signal draw on [Ponytail](https://github.com/DietrichGebert/ponytail) at revision [e3ba2aa6f1e6f0bc4d69eb09c9f0d0a93af56156](https://github.com/DietrichGebert/ponytail/tree/e3ba2aa6f1e6f0bc4d69eb09c9f0d0a93af56156). A-Novel owns this adaptation, and its own rules on architecture, dependencies, required behavior and tests keep their authority over it. A change from upstream comes in only as a reviewed edit to this page. Ponytail is distributed under this license:

```text
MIT License

Copyright (c) 2026 DietrichGebert

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
