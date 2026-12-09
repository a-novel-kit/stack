---
name: write-infra
description: >
  Plan, change, review or operate a-novel/infra: OpenTofu roots and modules, the plan-on-PR and
  apply-on-merge pipeline, Google Cloud identities and networks, the production cluster with its
  workloads and databases, recovery drills, and runbooks. Load for any change under that repository,
  and before running or handing over any `gcloud` command. Service code and migrations belong to
  their service skills.
---

# Maintain infrastructure

`a-novel/infra` is production as GitOps OpenTofu: a pull request plans each root as a read-only
identity, and a merge to `master` deploys it. This skill holds what an agent does apart from a
person changing infra by hand: what it never runs, how it hands commands and labels over, and what
it reports.

## Read first

| When you                                                     | Read                                                                                                                                                                                       |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Start any infra change                                       | `app/infra/CONTRIBUTING.md#from-pull-request-to-production`, `app/infra/docs/ops-basics.md#why-the-repository-is-laid-out-this-way`                                                        |
| Place a resource, a module, an input or a secret             | `app/infra/CONTRIBUTING.md#where-code-goes`, `app/infra/CONTRIBUTING.md#rules`                                                                                                             |
| Write or change tests                                        | `app/infra/CONTRIBUTING.md#tests`                                                                                                                                                          |
| Change a workflow, an action or `.github/scripts`            | `app/infra/CONTRIBUTING.md#workflows-and-scripts`                                                                                                                                          |
| Verify before pushing                                        | `app/infra/CONTRIBUTING.md#validate-locally`, `app/infra/CONTRIBUTING.md#plan-against-production`, `app/infra/CONTRIBUTING.md#without-production-access`                                   |
| Write, split or stack pull requests                          | `app/infra/CONTRIBUTING.md#pull-requests`                                                                                                                                                  |
| Review a Renovate update or a Helm chart major               | `app/infra/CONTRIBUTING.md#review-a-dependency-update`                                                                                                                                     |
| Judge what a green plan proves                               | `app/infra/docs/change-safety.md#what-a-plan-proves`                                                                                                                                       |
| Move, import or forget resources, or rename an input         | `app/infra/docs/change-safety.md#move-adopt-and-forget`, `app/infra/docs/change-safety.md#cross-root-reads`                                                                                |
| Delete or unprotect a resource                               | `app/infra/docs/change-safety.md#retire-protected-resources`, `app/infra/docs/runbooks/deployments.md#deletions-and-weakened-protections`                                                  |
| Change IAM, or the plan or deploy identity                   | `app/infra/docs/change-safety.md#iam-changes`, `app/infra/docs/ops-basics.md#identities`                                                                                                   |
| Change Jobs, workloads, replicas or manifests                | `app/infra/docs/change-safety.md#kubernetes-resources`, `app/infra/docs/architecture.md#cluster`                                                                                           |
| Change egress, DNS or the perimeter                          | `app/infra/docs/change-safety.md#network-and-perimeter`, `app/infra/docs/architecture.md#network`                                                                                          |
| Change a database or its backups                             | `app/infra/docs/runbooks/database.md`, `app/infra/docs/change-safety.md#databases-and-backups`, `app/infra/docs/architecture.md#databases-and-backups`                                     |
| Change service TLS or an API's callers                       | `app/infra/docs/change-safety.md#service-tls`, `app/infra/docs/architecture.md#services`                                                                                                   |
| Size nodes, budgets or quotas                                | `app/infra/docs/architecture.md#cluster`, `app/infra/docs/costs.md`, `app/infra/docs/change-safety.md#what-a-plan-proves`                                                                  |
| Change a platform's Gateway, routes or public edge           | `app/infra/docs/change-safety.md#what-a-plan-proves`, `app/infra/docs/runbooks/alerts.md#gateway-refused`                                                                                  |
| Handle a release, a hotfix or a failed deploy                | `app/infra/docs/runbooks/deployments.md`                                                                                                                                                   |
| Add a service or a platform                                  | `app/infra/docs/runbooks/new-service.md`                                                                                                                                                   |
| Upgrade a PostgreSQL major, or plan a downtime               | `app/infra/docs/runbooks/database.md#postgresql-major-upgrades`, `app/infra/docs/runbooks/downtime.md`                                                                                     |
| Bring or keep a workload's Grafana coverage                  | `app/infra/docs/grafana.md`                                                                                                                                                                |
| Configure a repository, its rulesets, teams or secret access | `app/infra/docs/architecture.md#repository-config`, [Create a repository](../../../docs/sysadmins/create-repository.md), [Configure repositories](../../../docs/sysadmins/repositories.md) |
| Run or change a recovery drill                               | `app/infra/docs/runbooks/recovery.md`                                                                                                                                                      |
| Add or rotate a secret, an App key or a Grafana token        | `app/infra/docs/runbooks/secrets.md`                                                                                                                                                       |
| Answer a Grafana alert or a failed CronJob                   | `app/infra/docs/runbooks/alerts.md`                                                                                                                                                        |
| Change the organization guardrails, or rebuild from nothing  | `app/infra/docs/runbooks/setup.md`                                                                                                                                                         |
| Inspect or repair OpenTofu state                             | `app/infra/docs/runbooks/state.md`                                                                                                                                                         |
| Debug from the live state                                    | `app/infra/docs/change-safety.md#read-the-live-state`, `app/infra/docs/runbooks/database.md#when-a-database-never-serves`                                                                  |
| Meet an OpenTofu, provider or pipeline trap                  | `app/infra/docs/change-safety.md#opentofu-and-provider-traps`, `app/infra/docs/change-safety.md#pipeline-internals`                                                                        |

Read the linked sections before acting; this skill holds only the agent-specific process.

Load `prefer-small-solutions` throughout, `write-github-actions` for workflows, `plan-feature` for
architecture, `choose-dependency` before adding a tool, `document-code` for HCL comments, and
`write-project-docs` for CONTRIBUTING, `docs/` and the runbooks.

## Authority

- **Never apply, dispatch or re-run a production workflow, and never change IAM by hand.** Push a
  branch and let the pull request plan it. A failed deploy job that needs a re-run, such as the
  one-time failures change safety expects, goes to the developer as
  `gh run rerun <run ID> --repo a-novel/infra --failed`.
- **Never apply `allow-resource-deletion` or `allow-downtime`.** Hand the label to a maintainer or
  an admin, with its `gh pr edit` command. A PostgreSQL major also needs its service's planned
  downtime, which a repository admin schedules with `downtime.yaml`: hand that over too.
- **Use `gcloud` only for reads,** and only when the user allows it in the session and holds ops
  access ([check-access](../check-access/SKILL.md)). The useful read is the plan of Plan against
  production. Without ops access, prove plans offline, as Without production access shows.
- **Name every `gcloud` target explicitly,** in a command you run and in one you hand over:
  `--project`, and `--zone`, `--region` or `--location` whenever the command takes one, as literal
  values from foundation's `terraform.tfvars`. Never rely on the active `gcloud config`, a
  `CLOUDSDK_*` variable or a shell variable the reader may not have set: a default left by other
  work runs the command on the wrong project or cluster.
- **Never dispatch `approve-pr.yaml`:** that records a review nobody did. When the user is an admin
  of a-novel/infra and opened the pull request, they review it, then record it with
  `gh workflow run approve-pr.yaml --repo a-novel/infra -f pull_request=<PR URL>`. The workflow
  refuses anyone else's pull request. A bot's pull request merges on its own only in the cases that
  [How they merge on their own](../../../docs/process/dependency-updates.md#how-they-merge-on-their-own)
  lists for infra; any other bot pull request waits for a maintainer's or an admin's review on
  GitHub.

## Route the work

- Creating a repository: follow [Create a repository](../../../docs/sysadmins/create-repository.md),
  and hand the developer its release App install, ready to run, before the creating pull request
  merges.
- Admitting a repository to the Drive visual-test identities: follow
  [Subscribe a repository to Drive visual tests](../../../docs/sysadmins/visual-tests.md),
  whose later steps run after the merge.

## Deliver

Prove a refactor is a no-op before review, and report each root's expected plan in the pull
request, as Pull requests describes. In the handoff, list what must be done by hand and who holds
it:

- the deletion or downtime label (a maintainer or an admin);
- a planned downtime (a repository admin);
- the re-run of a deploy's failed jobs;
- the admin-bypass merge after a required-check rename (an admin);
- the GitHub settings the root does not manage (core).

## Shell and git notes

- **The developer's shell is zsh, and it does not word-split.** `set -- $pair` receives one
  argument. Use arrays, or `gh … --field Name --value V`.
- **`git rm` and `git mv` stage at once.** Unstage everything before committing a logical subset
  with explicit paths.
