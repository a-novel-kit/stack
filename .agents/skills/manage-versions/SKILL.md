---
name: manage-versions
description: >
  Keep cross-repo changes version-compatible through development, releases, and consumer pins.
  Load when repos must remain compatible to merge: unreleased dependencies, proto/REST contract
  changes, or breaking published symbols.
---

# Cross-repo version management

Keep repositories that change together version-compatible: the dependency releases first, its
release reaches each consumer through Renovate, and a breaking contract moves in stages. The
developer guide holds every rule; this skill holds your part in it.

Load it with the repo-kind skill that applies (`write-go-kit` for a `kit/` change,
`write-go-service` for a service change), with `git-conventions` (the breaking-change commit
footer) and `implement-feature` (the layered-branch workflow these cross-repo plans extend).
`coordinate-landing` owns an Epic's landing and recovery; `prepare-release` sizes a release and
writes its migration guide.

## Read first

| When you                                                  | Read                                                                                                                                                                                                   |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Check how one repository pins another                     | [Versions: How repositories depend on each other](../../../docs/process/versions.md#how-repositories-depend-on-each-other)                                                                             |
| Plan or order a change across repositories                | [Versions: Order a cross-repository change](../../../docs/process/versions.md#order-a-cross-repository-change)                                                                                         |
| Build a consumer on an unreleased dependency              | [Versions: Build against an unreleased dependency](../../../docs/process/versions.md#build-against-an-unreleased-dependency)                                                                           |
| Bring a release into a consumer                           | [Versions: Bring a release through Renovate](../../../docs/process/versions.md#bring-a-release-through-renovate)                                                                                       |
| Take a fresh npm release early, or rebase a pnpm lockfile | [Versions: The pnpm release age](../../../docs/process/versions.md#the-pnpm-release-age)                                                                                                               |
| Change or remove a contract other repositories use        | [Versions: Change a shared contract in stages](../../../docs/process/versions.md#change-a-shared-contract-in-stages)                                                                                   |
| Recover a stuck or broken cross-repository change         | [Versions: When a cross-repository change goes wrong](../../../docs/process/versions.md#when-a-cross-repository-change-goes-wrong)                                                                     |
| Explain who releases and what a cut does                  | [Releases: Who releases](../../../docs/process/releases.md#who-releases), [Run a release](../../../docs/process/releases.md#run-a-release)                                                             |
| Fix a released line, or a vulnerability under embargo     | [Releases: Hotfix a released line](../../../docs/process/releases.md#hotfix-a-released-line), [Fix a vulnerability under embargo](../../../docs/process/releases.md#fix-a-vulnerability-under-embargo) |
| Diagnose a tag without its GitHub Release                 | [Releases: Deep dive: a tag without its Release](../../../docs/process/releases.md#deep-dive-a-tag-without-its-release)                                                                                |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Your part in a cross-repo change

- **You never publish, merge or push `master` on your own.** A person starts every release and
  hotfix, and a non-interactive token must lack those rights server-side. Releases, hotfixes and
  approvals take access most developers lack: check it with
  [check-access](../check-access/SKILL.md) before you ask for one.
- **Only a draft pins a pseudo-version.** Before you mark the consumer ready, ask the developer to
  cut the dependency's release, bring it through Renovate, and drop the pin commit as you rebase.
  Never mark the consumer ready on the pseudo-version and ask afterwards.
- **Write the merge order down twice:** in the consumer's PR description, and as `TaskCreate`
  entries so the order survives the session.
- **Run the consumer search yourself** before writing the first PR of a staged change, and paste
  its file list into the PR description.
- **Hand off what you cannot do.** When the dependency has merged and you cannot release it, say
  so in one line: "golib#NNN is merged; needs a release tag before service-foo#MMM can land:
  dispatch Renovate there once `vX.Y.Z` is out."

## Bring a release through Renovate

Follow the page's steps. Dispatch Renovate in each consumer yourself the moment the release's
publishing run ends, instead of waiting for its schedule, and dispatch again when the first run
raced the publish. Never pin the release in a feature branch. On a red bump, push only the
migration onto Renovate's branch; the push withholds the auto-approval, so ask a maintainer to
approve it, as for a pre-1.0 uikit bump.
