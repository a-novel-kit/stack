# The board

This page is about how a feature travels from an idea to code to a shipped release, and how the board tracks it on the way.

As a contributor to `a-novel` and `a-novel-kit`, you turn ideas into features and grow the application. Each organization tracks its work on a board ([a-novel's](https://github.com/orgs/a-novel/projects/7) and [a-novel-kit's](https://github.com/orgs/a-novel-kit/projects/1)). The boards take on the bookkeeping, so you can focus on the three human gates: the specification, the review and the release.

Work starts with **the intention**, the non-technical specification behind your idea. Before you push any code beyond a small, obvious edit, you write that specification into a GitHub issue. There you refine the scope, gather the resources you need and track your progress. The specification is the first human gate, because everything after it builds on it. Taking the time to refine it makes the [whole planning process](#planning-an-issue) smooth and well scoped. Once it holds, the issue becomes a Task, a Feature, an Epic or an Initiative, depending on its size.

Then comes the **implementation**. Most of the time, that means opening a Pull Request, a branch that holds a working copy of the code. Once a Pull Request is tied to a Task, the Task enters [the development cycle](#the-development-cycle) and moves to In progress. A draft Pull Request backs up work nobody else needs to see yet.

Marking the Pull Request ready moves the Task to In review, the second human gate. Mark it ready as soon as someone else should look at it. A maintainer reviews the code, asks for changes and finally approves it. The Pull Request then merges to master, and the Task moves to Awaiting release.

Merged code has not reached production yet. It waits on master, the branch every release is cut from. Cutting the release is the third human gate. The release is what ships to production: versioned, stable code.

On the board, each state is a column. Every issue is a card in the column of its state, and work moves from left to right:

```text
  Triage       Ready        In progress  In review    Awaiting release
  ┌───────┐    ┌───────┐    ┌───────┐    ┌───────┐    ┌───────┐
  │ Task  │    │ Task  │    │ Task  │    │ Task  │    │ Task  │
  └───────┘    └───────┘    └───────┘    └───────┘    └───────┘
   ◆ spec      └ board moves them ┘      ◆ review     ◆ release
```

Each ◆ marks a human gate.

## What deserves your attention

You can delegate execution, even the writing of the code. You cannot delegate comprehension and judgment, and the three gates are made of nothing else:

- 🎯 **Make the spec sharp.** It is the whole foundation. A vague spec builds the wrong thing, and clean code never redeems a wrong target.
- 🔍 **Read the code until you understand it.** The review is where you learn what was built. A rushed review lets bugs and weak structure through, and every later change builds on them.
- 🚀 **Ship only when the work is ready.** The release is a deliberate choice of when. Good work shipped at the wrong time still lands badly.

The board catches none of this. Only a person who understands the work can. The spec is yours. The review belongs to a maintainer, and the release to the repository's owners or core, as [Roles and access](./roles) lists. Spend your attention at your gate, and trust the board with the rest.

## Shaping the work

Part of the specification is sizing the feature and splitting it. A **feature** is the intention itself, the idea you set out to deliver. On the board it becomes one or more **issues**, and each issue's **type** marks its size:

| Type           | What it is                                                                                            |
| -------------- | ----------------------------------------------------------------------------------------------------- |
| **Task**       | One branch of work, one Pull Request; the leaf you build.                                             |
| **Feature**    | One capability built over several Tasks, usually in one repository.                                   |
| **Epic**       | Several Tasks that must land together, across the repositories they touch; the unit that lands whole. |
| **Initiative** | Several Epics, for an effort that spans many releases.                                                |

A feature enters as a single issue, and its size sets the top level. A small feature is one Task. A feature of several Tasks in one repository is a Feature issue, and a larger one is an Epic or an Initiative. You build downward from there, one level at a time. Each issue carries its own intention and clears its own [gate](#planning-an-issue) before the level beneath it is written. An Initiative is settled before its Epics, and an Epic before its Tasks.

Only a Task is ever implemented. A Feature, an Epic or an Initiative does no work of its own. It coordinates the level below and keeps each child on the broader goal. A Feature issue can stand alone or sit under an Epic. Under an Epic, its Tasks land with the rest of the Epic. A request filed through the feature request form starts as a Feature issue, and a bug report as a [Bug](#bugs-and-hotfixes).

### Initiatives and Milestones

An **Initiative** is too large to build directly, so no Pull Request ever links to it. You plan it like any issue. It then skips the implementation statuses and sits in a dedicated **Tracking** status while its Epics are worked. It reaches **Awaiting release** once all its Epics have merged.

A **Milestone** is a separate GitHub construct. It is a named grouping with a due date and no spec of its own, and it collects the issues aimed at one outcome. The Roadmap view ([a-novel](https://github.com/orgs/a-novel/projects/7/views/4), [a-novel-kit](https://github.com/orgs/a-novel-kit/projects/1/views/3)) groups the board by Milestone. For now, a Milestone belongs to a single repository, so a goal that spans several repositories needs a Milestone of the same name in each. An effort that spans several releases keeps one Milestone for all its Epics.

### Meta tasks

Some work writes no code, such as creating a repository, changing a setting or granting a permission. That work is a **meta task**. It carries a `meta` label and skips the code lifecycle: once the change is made, you move it from Ready to **Applied** by hand. Keep meta tasks in their own Epic, apart from code Tasks.

### Working with issues

One rule splits the work: **two Tasks share an Epic only if they can land concurrently**, merged to master and shipped together without downtime. One Task is one branch and one Pull Request, so two pieces of work are always two Tasks, in the same repository or not. If they can land at once, one Epic holds them. If [one must ship before the other can, they need separate Epics](#ordering-across-repositories), tied together by an Initiative.

Your code lives in a Pull Request, and the board follows the issue behind it, so tie the two together. Name the issue in the Pull Request's description, by its full address: the organization, the repository and the number.

```text
<summary>

Closes a-novel-kit/golib#123
```

`123` is the number GitHub shows next to the issue's title. When the Pull Request merges, GitHub closes the issue and records that this code delivered it. The board watches that record to move the issue forward. A bare `#123` finds an issue only in the Pull Request's own repository, so a planning issue in `.github` never links and stays still on the board. Write the full address every time. The whole lifecycle turns on this link, and [Pull requests](./pull-requests) covers the rest of the description.

Tasks and Features live in the repositories they touch, next to the code. An Epic or an Initiative that spans repositories lives in the `.github` repository of the organization that owns the outcome, and one whose work stays in one repository lives there. An Epic in `.github` adopts its Tasks as children across repositories, so a feature that touches five repositories still rolls up to one place. A dependency in the _other_ organization cannot be a child, so the Epic tracks it as a plain link and a blocked-by dependency.

GitHub's **blocked-by** relationship records order between issues: an issue that cannot start before another ships is blocked by it. The board shows the mark on the card.

### Labels and assignees

An issue's type carries its kind, the board's fields carry its priority and size, and blocked-by carries its order. Labels mark only what none of those say:

- `meta`: work with no Pull Request, a [meta task](#meta-tasks).
- `epic:<N>`: on a Pull Request, its membership in Epic N, as [Why an Epic lands whole](#why-an-epic-lands-whole) explains.
- `automation:paused`: on an Epic issue, it [stops that Epic's automation](#when-the-board-needs-you).
- `escalation`: a ticket the board files when it needs a person.
- `documentation` and `dependencies`: the area a change touches.
- `good first issue` and `help wanted`: signals for newcomers.

The labels that waive a check on a Pull Request count only from certain roles, as [Roles and access](./roles) lists.

Assign each issue to the person who creates it. The owner can hand it over later, and no issue sits without one.

## Naming an issue

A title says what the issue **delivers**, and the type sets how broad that is. An Initiative names a whole area of work, and a Task a single change. A title never names how the work is built or which version ships it, since those are attributes of the work.

Follow one feature, the notifications work, as its title tightens with the type:

- An **Initiative** names the area of effort: ✅ **Contributor notifications**.
  - ❌ _Q3 notifications_: a calendar box the effort outlasts.
  - ❌ _Fluxer notifications for GitHub activity_: too narrow, that is one Epic inside the area.
- An **Epic** names the goal it delivers: ✅ **Fluxer notifications for GitHub activity**.
  - ❌ _v2.3.0_: the version it ships in, not the goal it reaches.
  - ❌ _Notifications_: too broad, that is the whole Initiative.
- A **Feature** names the capability it adds: ✅ **Mention contributors in Fluxer posts**.
  - ❌ _Mentions, phase 2_: a step count, not the capability.
  - ❌ _Look up Fluxer ids_: one change inside it, a Task.
- A **Task** names the single change: ✅ **Resolve a GitHub user id to a Fluxer id**.
  - ❌ _Various notification fixes_: vague and plural, where a Task is one branch.
  - ❌ _Edit `notify.ts`_: the file it touches, not the change it makes.
- A **Bug** names the broken behavior: ✅ **Fluxer pings fire twice on a re-run**.
  - ❌ _Notifications broken_: names neither what breaks nor how.
  - ❌ _Bug in `notify.ts`_: a guess at where it lives, not what the reader sees.

A **Milestone** names its repository and its goal: ✅ **JWT: security hardening & API modernization**. A bare version such as _v1.2.0_ means nothing on a board that lists every repository's milestones together. The version belongs on the Epic, and several Epics can share one goal-named Milestone.

## Planning an issue

Planning is the first human gate, and every issue clears it before anything follows from it: the code of a Task, or the children of a Feature, an Epic or an Initiative. It produces a specification good enough to build from, or to break down, without guessing.

**Open the issue before you push.** Cross-repository, contract, architecture, data-model and dependency work gets an issue before its first push, and so does anything ambiguous. You may settle the specification with a local draft first, since working code often answers a design question faster than a discussion. Keep that draft unpushed until it is agreed, then write the specification it settled into the issue before you push. A small, unambiguous edit to one repository, such as a typo or a one-line fix, can go straight to a Pull Request. [Design a change](./design) says when the issue also needs a design.

**Write the goal in product terms.** Say what the feature does and why, the scope it covers and leaves out, and the resources it relies on. Leave the code-level how to whoever implements it. A spec that pins the code down goes stale as the work drifts, and it leaves the implementer no room to find a better way. When the work needs a design, the issue also records the approach you agreed on, as [Design a change](./design) describes.

The Task form in each organization lays the body out: **Affected repositories**, **Goal**, **Scope** (In and Out), **Context & findings**, **Proposed approach**, **Cross-repo & rollout**, **Work breakdown**, **Risks & security** and **Out of scope / future**. An issue filed from the command line uses the same headings.

**Keep the body current, and discuss in comments.** The body holds the plan as it stands. Open questions, options and answers go in comments, so the body stays readable and a reply can address one point. Fold each settled question back into the body.

**Size it and rank it.** Give the issue a Size, for how much work it is, and a Priority, for how soon it matters, when you create it. Size runs from XS to XL. Priority runs from P0, drop everything, to P4, nice to have. The board orders what comes next from both. If the Size outgrows a single branch, the issue is a Feature, an Epic or an Initiative. Split it, and plan each child in turn.

**Then get it accepted.** Add the issue to your organization's board, named Tasks, with `--project Tasks` on `gh issue create` or **Projects** in its sidebar: nothing adds it for you. It joins in Triage. A groomed specification waits there until someone accepts it into Ready and opens it for work. That acceptance is the gate. An issue written from an agreed draft was accepted with the draft, so you move it to Ready as you create it. Everything downstream rests on what you settle here, so spend the time now rather than in review. Accepted work that must wait its turn, such as a later stage, goes to Backlog instead and moves to Ready when its turn comes.

### Filing a side find

Work often turns up more work than its issue should carry. File each find as an issue of its own: folding it into the current one bloats the scope and delays it.

- File it in the repository it would land in, with its type, no parent and no Milestone, and add it to the board. It stays in Triage until the next [grooming pass](#grooming-the-board) assesses it.
- Check it against the code first. A defect that turns out to be fixed already costs whoever picks it up their whole slot.
- Write a body that stands alone: what you spotted, the evidence and why it matters.
- Name it under **Out of scope / future** in the issue that found it.
- Finds meant to be picked up as one batch share a goal-named Milestone, of the same name in each repository.

## The development cycle

This section is for when you write the code yourself. The shape is the same in every repository, and each repository's own `CONTRIBUTING.md` adds the language, the stack and the tools.

**Read the local guidelines first.** Every repository has its own conventions, and they outrank any general habit. Read them before writing a line, so your code lands in the shape reviewers expect.

**Break the work into small steps.** Build a large change as a sequence of small pieces that each stand on their own. Small pieces are easier to write and far easier to review.

**Test what the draft needs, then complete the suite.** While you draft, write the tests that reproduce a bug, protect a risky invariant or settle a design question. Once the issue's scope is approved, complete the regression suite for everything the change touches. A suite written before the scope settles gets rewritten with it.

**Mark the Pull Request ready as soon as someone else should look.** A draft only backs up unfinished work, and nobody can approve one. Ready moves the Task to In review and calls in a maintainer. Ready is not mergeable: the approval, the complete tests and a final cleanup gate the merge. [Pull requests](./pull-requests) covers the description and the hand-off.

**Keep CI green.** Every push runs the checks. Clear what they flag, so the reviewer reads working code.

**Push one signed commit.** Squash your checkpoint commits into a single signed commit before the first push, as [Git](./git) describes.

**Finish with a cleanup.** Before the merge, reread the whole affected path and remove what the draft left behind, as [Simplicity](/practices/simplicity) describes.

## Why an Epic lands whole

An Epic's Tasks make one **atomic landing**: they merge together, or not at all. They are the parts of one feature, so master never carries half of one, such as a client with no endpoint or an endpoint no client calls. This rule shapes how you plan.

A required check, the **merge-gate**, holds an Epic together. A Pull Request joins an Epic through an `epic:<N>` label, where `N` is the Epic's issue number. Applying a label takes triage access on the repository, so anyone who can write to it can add the label, and the label is a trusted claim. A `Closes` keyword is not, since the author controls it. The gate holds every member until all of them are ready and approved, then passes them at once, and the merge queue lands them together. Each Task stands on its own, so master still builds during the brief window while they land.

Once the whole set has held merge-ready, every member ready and approved, for two minutes, the gate freezes the member set into the Epic's body, the **activation snapshot**. From then on the snapshot is the set. A member that loses its label or closes stays a member, and a Pull Request labeled later waits for the next **wave**, the next set to land. Removing a label therefore never pulls a Pull Request out of a landing: [pause the Epic](#when-the-board-needs-you) instead.

A member can still drop out of the merge queue while its siblings merge. The board gives that stray 45 minutes, the **grace window**, and re-arms its auto-merge to bring it back. A stray still out after the window makes a **partial landing**, and the board [freezes the rest](#when-the-board-needs-you) of the Epic. The fix is almost always to roll forward and get the stuck sibling in. Reverting what already merged is a last resort, run by hand, because undoing a merge is far more dangerous than finishing one.

## Ordering across repositories

Not every feature can land whole. A repository sees another's work only once it is **published**, not merely merged. A service can only use a released version of a library, so the library's new function must ship before the service can call it. Two such pieces cannot share an Epic, so dependent work ships as a sequence of releases. [Versions](./versions) covers how a repository picks up another's release.

A breaking change is the clearest case, and it always takes two Epics. An **expand** Epic adds the new path beside the old one and ships it, so both work at once. A **contract** Epic then removes the old path, once the expanded release is out and nothing needs the old path anymore. Each Epic lands whole on its own, and any order is safe between them.

An Initiative or a Milestone plans these ordered Epics into numbered **Stages**. A Stage's Epics land together, and the next Stage waits for the earlier one to ship, so its Epics can build on a published version. This is the atomic-landing rule one level up. Epics that can land concurrently share a Stage, and one that must wait falls to a later Stage. Unrelated Epics share no Stage, so a release may ship several at once.

Draft a later stage ahead, as its own Epic in Backlog, blocked by the Epic before it. The whole plan is then visible, and the next stage is ready to pick up when its turn comes.

The board's Stage field holds the numbers, plus **Unscheduled** for work not yet placed. A number is absolute: an issue keeps its stage for good, and a finished stage keeps its number. An Epic and its Tasks carry the same number, and what comes next is the lowest stage not yet done. For now, the numbers are set by hand when an issue is created, and no automation reads them.

## Shipping

Merging is not shipping. Master holds merged work, and a release is what reaches production. Cutting one is always a deliberate, human call.

Each repository ships on its own, as a `vX.Y.Z` tag. A release publishes everything on that repository's master at that moment. You cut it by running the repository's release workflow. The commits since the last release size it, so nobody picks the bump. The cut then waits at a protected gate until core or one of the repository's owners approves it, and whoever started it may approve it. No command releases from your machine. [Releases](./releases) covers the whole procedure. Once the release is out, the board archives that repository's Awaiting release items.

One repository ships with one release. A cross-repository Epic ships with a **release train**, a single dispatch that runs each repository's own release. The train runs them in any order, and re-running it finishes any that did not go out. An admin of the organization's `.github` repository dispatches it, as [Halt or roll back an Epic](/sysadmins/epics) describes.

A published version is permanent, and a tag never comes back. Recovery almost always rolls forward with a new release that supersedes the bad one.

## Bugs and hotfixes

A **Bug** is the leaf for a defect. It is built and tracked like a Task, on the same lifecycle and the same gates, with its own type to make its nature plain. A bug caught before it ships rides the ordinary cycle like any other Task.

A bug in a version already in production cannot wait for the next release. You **hotfix** it. Fix it on master first, through the ordinary cycle. An admin of the repository then runs its hotfix workflow with the release line, such as `1.4`, and the fix's commits. The workflow opens a backport Pull Request that carries each fix onto the line's `release/v1.4` branch. Merging the backport cuts the next patch from that line, behind the same release gate. [Releases](./releases) covers the hotfix in full.

A bug that spans repositories is an ordinary Epic, run fast.

## Grooming the board

Planning sets an issue's fields when it is created. Grooming keeps them true as priorities drift, scopes change, drafts pile up and new reports land in Triage. Run a grooming pass by hand, about once a week, over the work in hand: a Milestone, or one Epic. Sweep the whole board only when that is the goal.

A groomed board holds:

- A type, a Priority and a Size on every issue someone could pick up.
- Its Milestone on every issue that belongs to one. Adding an issue to the board sets no Milestone, so an issue with a Stage and no Milestone was missed.
- A Target date on every active issue, one with an open linked Pull Request, and a due date on every Milestone.
- Nothing lingering in Triage, and no stale draft.

A pass works through the scope in this order:

1. **Survey both boards.** A Milestone's work often spans both organizations. Select on the Milestone's title, which every repository's copy shares.
2. **Drain Triage.** For each issue in Triage, confirm its type and give it a Priority and a Size. Then move it to Ready, or to Backlog when it must wait. Leave `escalation` tickets out: they are [signals](#when-the-board-needs-you), not planned work.
3. **Rank.** Order the set by Priority, and name the P0 and P1 issues not yet in progress: that list is what comes next. Re-rank where reality drifted. A P2 now blocking a release becomes P1, and a P1 nobody will touch becomes P3.
4. **Re-size.** Give a Size where one is missing, and re-estimate where the scope changed. An issue whose Size keeps growing needs splitting into children.
5. **Date.** Agree a Target date for each active issue with its owner, and keep each Milestone's due date in step with the release plan. Dates are soft. A slip is information for the next pass, and every issue in flight needs a date to slip from.
6. **Refine the drafts about to start.** For a Backlog draft near its turn, check that its approach still holds, set its Size and Priority, confirm that what blocked it has shipped, and move it to Ready. Close a draft the plan has overtaken, since a stale draft misleads more than a missing one.
7. **Check the Stage numbers** of new issues, and that an Epic and its Tasks agree. Nothing shifts.

## When the board needs you

Most days the board runs itself. It heals its own drift within minutes and moves your work along as you go. Every so often, it hands something back to you.

**A Pull Request will not merge, and its gate is red.** The Pull Request is an Epic member, waiting for its siblings. An Epic lands whole, so each member holds until every other Task in the Epic is ready. The gate's summary lists the members still not ready. Get the rest approved, and the gate greens them together. The Pull Request itself needs no fix.

**A Pull Request is frozen.** Part of an Epic reached master and part did not, so the board froze the rest to keep master whole. If the missing piece can still merge, approve it and let it in: the next sweep lifts the freeze once the Epic is whole. Leave the frozen check alone, and leave auto-merge off on the frozen members. If a sibling was abandoned, the set can never be whole. The board then holds and waits for you, without guessing which survivors still form the feature. If the landed pieces have to come back out, an admin runs a rollback. The rollback reverts them in order, through the same review and gate, and asks for a typed confirmation.

**An Epic must stop while the others go on.** Add the `automation:paused` label to the Epic issue. The gate holds its members, and the freeze and the rollback leave it alone, while every other Epic keeps moving. The pause is best-effort: a failed read of the label skips it for that pass. Remove the label to resume.

**A parent closed with its only child.** The board closes a Feature, an Epic or an Initiative once all its children have closed, and a parent with one child has no other to wait for. Keep the first child open until its siblings exist. If the parent closed anyway, add its next child, reopen the parent, restore its card from the board's archived items and set its Status again.

**A ticket tagged `escalation` appears in the Triage view ([a-novel](https://github.com/orgs/a-novel/projects/7/views/3), [a-novel-kit](https://github.com/orgs/a-novel-kit/projects/1/views/2)).** The board opened it because a hotfix is stuck: a backport it could not open, or a patch that failed to cut. Fix the underlying problem, then close the ticket. The ticket is a signal, so do not size or groom it. A pile of open escalation tickets is itself the alarm.

**The board looks out of date.** A [sweep](#how-the-board-keeps-itself-in-step) re-checks everything every fifteen minutes and fixes any drift. To run it sooner, start the `reconcile-board` workflow of the organization's `.github` repository:

```bash
ORG=a-novel-kit # or a-novel
gh workflow run reconcile-board.yaml --repo "$ORG/.github"
```

**A release stalled halfway.** A release train fans out to many repositories, and one of them can park at its approval gate or fail after tagging. Re-run the train. It reads what actually shipped from the live tags and re-cuts only the repositories still missing. A tag with no published release behind it is flagged for a person.

**Everything has stopped.** The kill switch is on, and it halts every board automation at once during an incident. While it is on, no Pull Request can merge, and the hotfix workflow keeps running so an admin can still ship a patch. An organization owner turns the switch off by setting the `AGENT_KILL_SWITCH` organization variable to `off`, and the next sweep repairs whatever piled up. [Halt or roll back an Epic](/sysadmins/epics) holds the commands.

**A version in production has a bug.** [Hotfix it](#bugs-and-hotfixes). Fix it on master, then backport the fix to the release line.

## How the board keeps itself in step

This section explains the machinery, for when the board does something you did not expect. The system is built from GitHub's own parts (required checks, the merge queue and scheduled jobs) and driven by a single actor, the board's bot.

Each organization keeps one board, named Tasks, and grows it with saved views rather than more boards. Projects with many parallel teams run a board per team, and a project of this size works best from one place. A board cannot span two organizations, which is why each keeps its own.

Once a Task has a Pull Request, the bot writes the Task's status from what happened to the Pull Request:

| Pull Request     | Task status      |
| ---------------- | ---------------- |
| Draft            | In progress      |
| Ready            | In review        |
| Approved         | Done             |
| Merged           | Awaiting release |
| Closed, unmerged | Ready            |

While the Pull Request is open, the bot rewrites the status on each of its events, so a manual edit does not stick. The first status past Ready also stamps the Task's Start date. Before a Pull Request exists, the bot has nothing to read, so the early statuses are yours. An issue joins the board in Triage, and you move it to Ready or Backlog at the spec gate. A meta task never gets a Pull Request, so you set all its statuses by hand, up to Applied.

GitHub's built-in project workflows stay off, except _Item added to project → Triage_, which gives every new card a status. The others cannot see the board's own statuses, such as Awaiting release and Tracking, and _Pull request merged → Done_ would contradict the bot. The auto-add workflows stay off too, so every issue joins the board on purpose.

GitHub raises no event when a Status field changes. The board therefore never reacts to its own state. It always derives the state from the Pull Requests and issues underneath. That derivation runs the moment something happens, and again in a sweep every fifteen minutes that re-checks the whole board against GitHub. The next sweep repairs a dropped event, a missed webhook or a stray hand edit. That repair is why you can trust the board without anything guarding it.

A parent's status rolls up from its children in each sweep, for a Feature, an Epic and an Initiative alike. A parent moves to In progress as soon as one of its children does. It reaches In review once they all have, and Awaiting release once they all merge. An Initiative holds [Tracking](#initiatives-and-milestones) until all its Epics merge. A parent's Start date is its earliest child's. Either way, a parent summarizes what is under it.

Archiving keeps the board clean. A finished item leaves the active views: an issue once it closes, an Awaiting release item once its repository releases, and any item, such as a meta task, once it reaches **Applied**. A parent whose children have all closed is closed and archived too, one level per sweep. The board shows only live work.

The board answers trouble the same way every time. It stops, holds, and hands the problem to a person, and it never rewrites what happened. The [merge-gate and the freeze](#why-an-epic-lands-whole) are the clearest case. They hold a half-landed set for a person to finish instead of reverting a merge.

When the board needs a person, it says so. A hotfix that cannot be backported, or a patch that fails to cut, raises an escalation ticket on the board. A rollback that cannot be produced opens a held draft for a person to finish.

One switch stops everything if the automation misbehaves. The kill switch holds every Pull Request and stops every status write at once. It fails safe: any value other than a clear "off" halts the automation, so a typo stops the board instead of letting it run loose.

## Deep dive: the board from the command line

Everything above works from the GitHub web interface. These commands do the same from a terminal, which helps when you file several issues at once. Set the organization and its board first:

```bash
ORG=a-novel-kit
BOARD=1 # a-novel's board is 7
```

### Access you need

Your `gh` session needs the `repo` scope for issues and the `project` scope for the board's fields. Add the second once:

```bash
gh auth refresh -h github.com -s project
```

A scope only unlocks what your role allows:

- Setting labels, assignees or a Milestone takes triage access or more on the repository. Without it, GitHub drops them silently.
- Editing the board's fields takes write access on the board, which core grants per board.
- Deleting an issue takes the admin role on its repository.
- Adding or changing an issue type takes an organization owner.

[Roles and access](./roles) lists who holds each.

### File an issue

Adding an issue to the board sets neither its Milestone nor its fields. Pass `--milestone` when you create it, then set the fields as the next section shows. A Task under an Epic:

```bash
REPO=golib
EPIC="https://github.com/$ORG/.github/issues/<number>"
MILESTONE="Contributor notifications"
gh issue create --repo "$ORG/$REPO" --type Task --parent "$EPIC" \
  --assignee "@me" --project Tasks --milestone "$MILESTONE" \
  --title "Resolve a GitHub user id to a Fluxer id" --body-file body.md
```

The same command files an Epic in `$ORG/.github` with `--type Epic`, and an Initiative with `--type Initiative`. An Initiative then needs its Tracking status set on the board. A parent takes up to 100 children, and the hierarchy nests up to 8 levels.

Move or order an issue:

```bash
NUMBER=124
gh issue edit "$NUMBER" --repo "$ORG/$REPO" --parent "$EPIC"
gh issue edit "$NUMBER" --repo "$ORG/$REPO" --add-blocked-by 123
gh issue edit "$NUMBER" --repo "$ORG/$REPO" --body-file body.md
```

Give a Milestone its due date when you create it, or later by its number:

```bash
DUE=2026-07-15T00:00:00Z
gh api "repos/$ORG/$REPO/milestones" -f title="$MILESTONE" -f due_on="$DUE"
gh api "repos/$ORG/$REPO/milestones/<number>" -X PATCH -f due_on="$DUE"
```

A draft that never gathered any history can be deleted by a repository admin. Close any other issue instead, so its history stays:

```bash
gh issue delete "$NUMBER" --repo "$ORG/$REPO" --yes
```

### Set the fields

Fields and their options have IDs. Read the board's ID, then list its fields with their options:

```bash
PROJECT_ID=$(gh project view "$BOARD" --owner "$ORG" --format json --jq .id)
gh project field-list "$BOARD" --owner "$ORG" --format json
```

Set a single-select field, such as Priority, Size, Stage or Status, on the issue's card, with the IDs from that list. A date field, such as Target date, takes `--date` instead:

```bash
FIELD_ID="<field id>"
OPTION_ID="<option id>"
DATE_FIELD_ID="<date field id>"
ISSUE_URL="https://github.com/$ORG/$REPO/issues/$NUMBER"
ITEM=$(gh project item-add "$BOARD" --owner "$ORG" --url "$ISSUE_URL" \
  --format json --jq .id)
gh project item-edit --id "$ITEM" --project-id "$PROJECT_ID" \
  --field-id "$FIELD_ID" --single-select-option-id "$OPTION_ID"
gh project item-edit --id "$ITEM" --project-id "$PROJECT_ID" \
  --field-id "$DATE_FIELD_ID" --date 2026-07-15
```

After filing a batch, scan the board for an issue with a Stage and no Milestone: that is the sign a `--milestone` was forgotten.

### Survey the board

List both boards, then select one Milestone's work:

```bash
gh project item-list 7 --owner a-novel --format json --limit 200
gh project item-list 1 --owner a-novel-kit --format json --limit 200 \
  --jq '.items[] | select(.milestone.title == "Contributor notifications")'
```

The list is a scan, not evidence. It has returned a single item for a populated board. Before you conclude that an issue left the board, read its cards from the issue itself:

```bash
gh api graphql -f query='query { repository(owner:"<org>", name:"<repo>") {
  issue(number: <n>) { id projectItems(first:10, includeArchived:true) {
    nodes { id isArchived project { number title } } } } } }'
```
