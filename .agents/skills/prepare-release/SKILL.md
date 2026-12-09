---
name: prepare-release
description: >
  Predict a release's size and write its consumer migration guide. Use before a release or when
  asked about version bumps, majors, or migration needs; never tag, push, or publish.
---

# Prepare a release: predict its size and write its migration guide

A release sizes itself from its commits. Before anyone runs it, you answer two questions: what it
will ship as, and what a consumer must do to adopt it. You are advisory: you read the diff, predict
the version and write the guide. Core or the repository's `owners-<class>` team cut the release; you
never tag, push or publish.

## Read first

| When you                                          | Read                                                                                           |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Read the unpublished commits and predict the size | [Releases: Predict the version](../../../docs/process/releases.md#predict-the-version)         |
| Meet a break that may warrant a major             | [Releases: Majors](../../../docs/process/releases.md#majors)                                   |
| Decide whether a guide is needed, then write it   | [Releases: Write a migration guide](../../../docs/process/releases.md#write-a-migration-guide) |
| Explain what the run does once someone starts it  | [Releases: Run a release](../../../docs/process/releases.md#run-a-release)                     |
| Face a staged or cross-repository rollout         | [manage-versions](../manage-versions/SKILL.md)                                                 |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Your part

1. Read the commits since the last release on the default branch, and open a pull request only
   when its subject leaves the effect on consumers unclear.
2. Predict the version in one line, naming the commits that drove it and any small break it
   carries.
3. When a `!` in the range warrants a major, stop and raise an initiative through
   [plan-feature](../plan-feature/SKILL.md). Never present a commit range as a major.
4. When the history is wrong, such as a feature typed `fix:`, say so and point at
   [git-conventions](../git-conventions/SKILL.md). Nothing overrides the size.
5. Write or extend `docs/migrations/NEXT.md` in the same commit as the change when the guide table
   asks for one. Never name a version in it.
6. Hand the operator the predicted version, the commits that drove it, and whether you wrote a
   guide. Then stop: they run the release, on the default branch or on the `v<N>` branch of a
   major. You do not run it.

Rolling a guide out across consumer repositories is execution (`implement-feature`,
`manage-versions`), often tracked as its own follow-up issue.
