# Roles and access

Access follows the work. Each member holds a role per kind of repository, through a GitHub team, and the gates on approvals, releases and settings check that role. Most members are developers, and many steps on these pages need more. When one does, ask someone who holds it.

## Roles

Every repository has a **class**: `service`, `platform`, `infra`, `library`, `workflows` or `meta`. The stack repository is library class, and the `.github` repositories are meta. Each role is a GitHub team per class, and a member joins the teams of the classes they work in. A role covers its class's repositories only: elsewhere, the member reads. The exception is each organization's bot-comment dispatcher, a-novel/.github and a-novel-kit/stack, where every tier team holds Write so that every member can post bot comments.

| Role       | Team                  | Repository role | What it adds                                                                                             |
| ---------- | --------------------- | --------------- | -------------------------------------------------------------------------------------------------------- |
| Developer  | `developers-<class>`  | Write           | Push branches, open pull requests, label, dispatch workflows, re-run jobs                                |
| Ops        | `developers-infra`    | Write           | With a Google account: production access, granted in a-novel/infra                                       |
| Maintainer | `maintainers-<class>` | Maintain        | The approvals and privileged labels that count, approval of jobs that read production                    |
| Owner      | `owners-<class>`      | Admin           | Ruleset bypass, release approval, hotfixes, admin-only workflows, `approve-pr` on their own work         |
| Core       | `core`                | Admin on all    | Owner of both organizations: their settings and teams, the kill switch, Bitwarden, Fluxer administration |

Ops production access covers the management plane, recovery, the services' namespaces on the cluster and the workload project's logs. [Add a member](/sysadmins/add-member) grants it, and [Promote a member](/sysadmins/promote-member) moves a member up a tier.

Pull request creation is limited to collaborators. You open pull requests only on repositories your role lets you write to, and a pull request from a fork is refused.

## Approvals and privileged labels

Anyone with write access can approve a pull request and add a label. The `review-gate` check counts an approval of the current head only from someone holding Maintain or Admin on the repository, or from the Agent App. That rule ties merging to the maintainer tier.

The privileged labels waive a check or spend resources, so they follow the same rule: one counts only when a maintainer, an admin or the Agent App applied it last. A push removes them all, since each approves the head it was added on.

- `allow-dependency-change`
- `allow-downtime`
- `allow-incomplete-translations`
- `allow-resource-deletion`
- `allow-screenshot-change`
- `allow-translation-drift`
- `append-only-override`
- `with-feature-env`

An admin can approve a pull request they opened themselves, through the repository's `approve-pr` workflow. Self-approval skips review, so it stays an escape hatch for urgent work or a repository with no other reviewer:

```bash
REPO=a-novel/service-json-keys
NUMBER=123
gh workflow run approve-pr.yaml --repo "$REPO" -f pull_request="$NUMBER"
```

## Gated runs

Anyone with write access can start most workflows. These check the role of whoever starts or approves them:

| Run                                        | Who                                                                 |
| ------------------------------------------ | ------------------------------------------------------------------- |
| A release cut                              | Core or the repository's owners approve it; the starter may approve |
| A pull request's jobs that read production | A maintainer, an owner or core approves them                        |
| A hotfix                                   | An admin of the repository                                          |
| An Epic's release train or rollback        | An admin of the organization's `.github` repository                 |
| A planned production downtime              | An admin of a-novel/infra: `owners-infra` or core                   |
| The kill switch                            | An organization owner                                               |

No bot can approve a release. [Releases](./releases) and [Halt or roll back an Epic](/sysadmins/epics) cover these runs.

## Access granted one by one

Some access comes with no role. Core hands it out on request:

- **Secret values** for `a-novel secrets`: the Fluxer bot tokens `FLUXER_READER_TOKEN` and `FLUXER_WRITER_TOKEN`, and the secrets a repository's `.a-novel/secrets.yaml` declares, as [Manage secrets](/cli/secrets) describes.
- **Write on a board**, granted per organization board. Editing the board's fields needs it.

Two more are yours already. Each member creates their own GitHub Packages token, as the [Node.js page](/dependencies/node) shows. Every member of an organization's teams can post [bot comments](/cli/bot-comments).

## Check what you hold

```bash
ORG=a-novel
REPO=service-json-keys
BOARD=7 # a-novel-kit's board is 1
gh api user/teams --jq '.[] | .organization.login + "/" + .slug'
gh api "repos/$ORG/$REPO" --jq .permissions
gh api "user/memberships/orgs/$ORG" --jq .role
gh api graphql -f query="{organization(login:\"$ORG\"){
  projectV2(number:$BOARD){viewerCanUpdate}}}"
```

The first command lists your teams. The second shows your role on a repository: `push`, `maintain` or `admin` set to `true`. The third prints `admin` for an organization owner. The last prints `true` when you can edit the board.

A token scope is not a role. `gh auth refresh -s admin:org` helps only an organization owner, and a 403 or a 404 caused by a missing role stays whatever scopes your token carries.

## When you lack access

Ask someone who holds the role: a maintainer for a review, an owner or core for a release, core for a secret or a grant. The gates are deliberate, so wait for the holder rather than working around one.
