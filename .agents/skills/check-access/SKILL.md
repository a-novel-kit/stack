---
name: check-access
description: >
  Know what the operator's GitHub roles, tokens and accounts allow, check before an operation a base
  contributor may lack, and state what is missing instead of trying. Load before approvals, merges
  past a gate, releases, privileged labels, repository or org settings, secrets, Google Cloud,
  Bitwarden or Fluxer, and when a call fails with 403, 404 or a missing secret.
---

# Check access

An agent acts with the developer's own `gh` token, secrets and accounts, so it holds exactly their
access. Most members are developers, and many operations in these skills need more. Before such an
operation, check that the developer holds what it needs. When they do not, tell them what is missing
and who holds it, then stop. The gates are deliberate: never retry, borrow another credential, fork,
switch tools or ask for a broader token scope to get past one.

## Read first

| When you                                                                      | Read                                                                                                                 |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Need the tiers, the classes and what each role adds                           | [Roles and access › Roles](../../../docs/process/roles.md#roles)                                                     |
| Approve, or rely on an approval or a privileged label                         | [Roles and access › Approvals and privileged labels](../../../docs/process/roles.md#approvals-and-privileged-labels) |
| Start or approve a release, hotfix, rollback, release train, downtime or halt | [Roles and access › Gated runs](../../../docs/process/roles.md#gated-runs)                                           |
| Need a secret value, board write or a packages token                          | [Roles and access › Access granted one by one](../../../docs/process/roles.md#access-granted-one-by-one)             |

Read the linked sections before acting; this skill holds only the agent-specific process.

An agent never applies a privileged label: it records a reviewer's decision.

## Check before acting

Run a check at the first operation that needs it, and reuse the answer for the session.

| Access               | Check                                                                                             | Holds when                            |
| -------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Teams                | `gh api user/teams --jq '.[] \| .organization.login + "/" + .slug'`                               | the team is listed                    |
| Role on a repository | `gh api repos/<owner>/<repo> --jq .permissions`                                                   | `push`, `maintain` or `admin` is true |
| Org owner            | `gh api user/memberships/orgs/<org> --jq .role`                                                   | `admin`                               |
| Token scopes         | `gh auth status`                                                                                  | the scope is listed                   |
| Local secret         | `a-novel secrets ls`                                                                              | the id is listed                      |
| Packages token       | `grep -q '//npm.pkg.github.com/:_authToken' ~/.npmrc`                                             | it succeeds                           |
| Google Cloud         | `gcloud auth list --filter=status:ACTIVE --format='value(account)'`                               | an `@agorastoryverse.com` account     |
| Project board        | `gh api graphql -f query='{organization(login:"<org>"){projectV2(number:<n>){viewerCanUpdate}}}'` | `true`                                |

A missing tool, such as `gcloud`, means the access is missing too. A scope is not a role:
`gh auth refresh -s admin:org` helps an org owner only, and a 403 or a 404 from a missing role is no
scope problem.

## When access is missing

Tell the developer which role or grant the step needs, that they lack it, and who holds it. Hand the
step over as a request to that holder, never as a command the developer cannot run: "needs a
maintainer's review", "an owner or core approves the release", "an infra admin schedules the
downtime". When the developer asks for such a command, answer with what is missing instead. Carry on
with the parts of the task that do not depend on the step.
