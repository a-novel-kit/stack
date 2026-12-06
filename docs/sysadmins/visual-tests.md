# Visual tests

The platforms and uikit compare their screenshots against reference batches kept in a private Google Shared Drive. A repository's CI uploads each run's screenshots, and a trusted maintenance workflow promotes master's batch to be the next reference. Subscribing a repository gives it two keyless Google identities, two Drive folders and the variables that name them, then seeds its first reference. A reference can also freeze, and the last section recovers it.

The workflows repository's adoption guides cover the repository's own wiring: [v1.33.0](https://github.com/a-novel-kit/workflows/blob/master/docs/migrations/v1.33.0.md) for Playwright journeys, and [v1.64.0](https://github.com/a-novel-kit/workflows/blob/master/docs/migrations/v1.64.0.md) for a Vitest browser project. This page provides the identities, folders and variables those guides consume, and the order that creates the first reference.

## Who does what

Most steps need more than a contributor holds:

| Step                                                     | Holder                                     |
| -------------------------------------------------------- | ------------------------------------------ |
| Admit the repository, and read its `visual_tests` output | ops, through an a-novel/infra pull request |
| Prepare Drive                                            | the Google Workspace owner                 |
| Set and delete the repository variables                  | core                                       |

[Roles and access](/process/roles) says who holds each role. Hand each step you cannot run to its holder.

## Admit the repository in infra

Add an entry to `visual_test_repositories` in a-novel/infra's `bootstrap/visual-tests.tf`, in a pull request. It takes a slug of 2 to 11 characters, the repository, and its numeric ID:

```bash
REPO=a-novel/platform-example
gh api "repos/$REPO" --jq .id
```

The validation admits `a-novel/platform-*` and `a-novel-kit/uikit`, whose organization IDs `local.visual_owner_ids` already holds. On merge, the deploy run's `bootstrap` job creates two service accounts, two workload identity providers and their two IAM members. Its `visual_tests` output then lists the `<slug>-visual-ci` and `<slug>-visual-maintenance` provider and account under `repositories.<slug>.identities`.

## Prepare Drive

The Workspace owner creates `<slug>/ci/references` and `<slug>/ci/results` in a Shared Drive, then grants:

- **`<slug>-visual-ci`:** Viewer on `references` and Contributor on `results`, on those folders alone.
- **`<slug>-visual-maintenance`:** Manager on the Shared Drive. Maintenance deletes batches permanently, and the Drive API refuses that organizer authority on a folder.

A failed Drive call adds its operation, HTTP status and Drive reason to the generic `Drive operation failed; check API access and quota in the private consoles`. At the `Download the current master reference` step, `(files.get, HTTP 404, notFound)` means the CI identity cannot see a folder. Either a share is missing, or the Shared Drive refuses outside and non-member access: a service account counts as outside the organization. Once the folders are visible, the helper's own messages name the missing capability, such as `The identity cannot upload platform results`.

## Merge the wiring first

The pull request that passes `test-playwright`'s Drive inputs and adds `visual-tests.yaml` merges before any variable is set. Drive turns on once `VISUAL_CI_PROVIDER` is non-empty, and from then on every run fails until a reference exists, the wiring pull request's own run included.

A wiring pull request that folds a required job into `test-browser`, as uikit's did with `test-storybook`, removes a required check, which [CI checks](/process/ci) covers. The GitHub root already provisions the `allow-screenshot-change` label.

## Set the repository variables

The GitHub root does not manage these variables, so set each by hand. The identity values come from the `visual_tests` output, under `repositories.<slug>.identities`:

| Variable                      | Value                                              |
| ----------------------------- | -------------------------------------------------- |
| `VISUAL_CI_PROVIDER`          | `ci.identity_provider`                             |
| `VISUAL_CI_ACCOUNT`           | `ci.service_account`                               |
| `VISUAL_MAINTENANCE_PROVIDER` | `maintenance.identity_provider`                    |
| `VISUAL_MAINTENANCE_ACCOUNT`  | `maintenance.service_account`                      |
| `VISUAL_REFERENCES_FOLDER`    | the folder ID of `references`, from its Drive URL  |
| `VISUAL_RESULTS_FOLDER`       | the folder ID of `results`                         |
| `VISUAL_SEED_SHA`             | master's head commit, at or after the wiring merge |

```bash
REPO=a-novel/platform-example
NAME=VISUAL_CI_PROVIDER
VALUE='<the value from the table>'
gh variable set "$NAME" --repo "$REPO" --body "$VALUE"
```

Repeat for each variable.

## Seed the first reference

Every Drive run fails with `No reference exists; explicit master seeding is required` until a first reference exists. Only the latest attempt of the master `main` run at the commit `VISUAL_SEED_SHA` names may create one.

1. Re-run the `test-browser` job of the master `main` run at that commit. The re-run stages a pending batch.
2. Wait for the `cleanup` job of `visual-tests.yaml` to promote that batch.
3. Delete the seed variable:

   ```bash
   gh variable delete VISUAL_SEED_SHA --repo "$REPO"
   ```

4. Re-run `test-browser` once more. The first reference is live once its `visual-comparison` status reads `matched:<seed sha>`.

## Recover a frozen reference

A master reference is frozen when master's `test-browser` fails on screenshot changes that merged pull requests already approved, and every re-run fails the same way. A commit without a pull request between the reference and master's head causes it, such as an admin's direct push. Only a run at master's head publishes a reference, so re-running an older run changes nothing.

Older workflows releases froze it in two more cases. Before v1.80.2, a release cut during an approved change's master run froze it. Before v1.83.2, a merged pull request whose master run never published a reference froze it, when that pull request's head run named an older baseline. An Actions outage or two close merges cause that.

1. Have the Workspace owner trash the current reference, the `playwright-<run>-<attempt>.tar` batch in `<slug>/ci/references`.
2. Set `VISUAL_SEED_SHA` to master's head commit, as in [Set the repository variables](#set-the-repository-variables).
3. Seed from that commit, as [Seed the first reference](#seed-the-first-reference) describes. Drive can list a trashed batch for about ten minutes, and a re-run that still finds it fails on the same drift. Re-run `test-browser` until one passes.
