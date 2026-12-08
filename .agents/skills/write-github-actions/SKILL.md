---
name: write-github-actions
description: >
  Write or review GitHub Actions workflows, composite actions, CI jobs, required checks, and
  rulesets across both organizations. Load before changing CI or governance configuration.
---

# Writing GitHub Actions

CI is written across two surfaces: the shared composite actions, reusable workflows and Renovate
presets of `a-novel-kit/workflows`, and each repository's `.github/workflows/*.yaml`, which calls
them pinned to a release tag. Read the neighbours before writing either: the patterns are already in
every file.

**Scope.** This skill routes authoring: workflow files, action manifests, presets, and the repo CI
config that turns a job into a required check. `monitor-ci` owns watching a run and diagnosing a
failure. `coordinate-landing` owns the cross-repo landing saga and merge-queue semantics.
`manage-versions` owns releasing the workflows repo and re-pinning consumers. Point at them; do not
restate them.

## Read first

| When you                                                                                                                | Read                                                                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Choose between a composite action, a reusable workflow or a local action                                                | [Workflows: choose the surface](../../../docs/practices/workflows.md#choose-the-surface)                                                                              |
| Set a workflow's triggers                                                                                               | [Workflows: triggers](../../../docs/practices/workflows.md#triggers), `kit/workflows/CONTRIBUTING.md#governance-engines`                                              |
| Restrict a dispatch to admins or maintainers, read a key on `pull_request_target` or `workflow_run`, or gate on a label | `kit/workflows/CONTRIBUTING.md#governance-engines`                                                                                                                    |
| Name a job                                                                                                              | [Workflows: job names are check contexts](../../../docs/practices/workflows.md#job-names-are-check-contexts)                                                          |
| Wire `needs:`                                                                                                           | [Workflows: the job graph](../../../docs/practices/workflows.md#the-job-graph)                                                                                        |
| Declare permissions, secrets or environments                                                                            | [Workflows: permissions](../../../docs/practices/workflows.md#permissions), [secrets and environments](../../../docs/practices/workflows.md#secrets-and-environments) |
| Pin an action                                                                                                           | [Workflows: pinning](../../../docs/practices/workflows.md#pinning)                                                                                                    |
| Add a `concurrency` group                                                                                               | [Workflows: concurrency](../../../docs/practices/workflows.md#concurrency)                                                                                            |
| Change a governance workflow copy                                                                                       | [Workflows: governance workflows](../../../docs/practices/workflows.md#governance-workflows)                                                                          |
| Build or clean images                                                                                                   | [Workflows: image builds](../../../docs/practices/workflows.md#image-builds)                                                                                          |
| Verify a workflow change                                                                                                | [Workflows: verify a change](../../../docs/practices/workflows.md#verify-a-change), [pitfalls](../../../docs/practices/workflows.md#pitfalls)                         |
| Write or change a kit/workflows action                                                                                  | `kit/workflows/CONTRIBUTING.md#writing-an-action`                                                                                                                     |
| Change a reusable workflow or a governance engine                                                                       | `kit/workflows/CONTRIBUTING.md#reusable-workflows`, `#governance-engines`, `#governance-design-rules`                                                                 |
| Prove a kit/workflows change                                                                                            | `kit/workflows/CONTRIBUTING.md#proving-a-change`, `#pitfalls`                                                                                                         |
| Edit a Renovate preset or a repo's `renovate.json`                                                                      | `kit/workflows/docs/renovate-presets.md#changing-a-preset`                                                                                                            |
| Change rulesets, required checks, environments or Actions settings                                                      | [Configure repositories](../../../docs/sysadmins/repositories.md)                                                                                                     |
| Add a label that waives a check                                                                                         | [CI checks: labels that approve one head](../../../docs/process/ci.md#labels-that-approve-one-head)                                                                   |
| Change how bot PRs are approved and requeued                                                                            | [Dependency updates: how they merge on their own](../../../docs/process/dependency-updates.md#how-they-merge-on-their-own)                                            |
| Change a Fluxer feed or an ignore rule                                                                                  | [CI checks: where CI talks to you](../../../docs/process/ci.md#where-ci-talks-to-you), [Audit-log alerts](../../../docs/sysadmins/audit-alerts.md)                    |
| Give an empty repository its CI                                                                                         | [CI checks: set up CI in an empty repository](../../../docs/process/ci.md#set-up-ci-in-an-empty-repository)                                                           |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Agent process

- **Check the developer's access** with [check-access](../check-access/SKILL.md) before a change
  that needs an org setting, a secret, a release or a privileged label. Repository settings change
  only through a-novel/infra's GitHub root (`write-infra`).
- **Leave the general rationale out of a `main.yaml`.** Reviewers get it from the Workflows page;
  comment only what is specific to that file.
- **Record a consumer-visible change** of kit/workflows, a renamed input or a new preferred path, in
  `docs/migrations/NEXT.md`; `prepare-release` owns writing it.
- **Never dispatch `release.yaml` to test a change.** Use its `dry_run` input.
- **Hand off to `monitor-ci`** once the branch is pushed. A change to a shared action is proven when
  a consumer re-pins to the released tag, which `manage-versions` sequences.
