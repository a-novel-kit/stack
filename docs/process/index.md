# From idea to release

Every change follows one path, from an idea to a release in production. Machinery carries most of it: the board tracks the work, CI checks it and the release workflow ships it. Three steps stay with people, because they need judgment: the specification, the review and the release.

```text
idea → issue → design → branch → pull request → review → merge → release
       ◆ spec                                   ◆ review          ◆ release
```

Each ◆ marks a human gate.

## The path

1. **Write the intention down.** An idea becomes an issue on the organization's board, with its goal, its scope and its size. Only a small, unambiguous edit to one repository skips this step. [The board](./board) covers issues, their types and how they move.
2. **Design what you cannot get wrong cheaply.** A change across repositories, a contract, a data model or a new dependency gets a design, recorded in its issue. [Design a change](./design) says when and how.
3. **Build on a branch.** The code lives on a short-lived branch and lands as one signed commit. [Git](./git) covers names, commit messages and history.
4. **Open a pull request.** It links its issue, describes the change and goes ready as soon as someone else should look. [Pull requests](./pull-requests) covers the description and the hand-off.
5. **Pass the checks and the review.** CI runs on every push, and a maintainer reads the code until they understand it. [CI checks](./ci) and [Reviews](./reviews) cover both sides.
6. **Merge.** The merge queue lands the pull request on `master`. An Epic's pull requests across repositories land together or not at all, as [The board](./board) explains.
7. **Release.** Someone starts the release, the commits size it, and an owner of the repository approves it. [Releases](./releases) covers the cut, majors and hotfixes.

A change that spans repositories follows the same path in each, in the order their dependencies impose. [Versions](./versions) covers that order, and [Dependency updates](./dependency-updates) how a release reaches the repositories that use it.

Each gate checks a role. [Roles and access](./roles) lists who holds which, and whom to ask when a step needs more than you have.
