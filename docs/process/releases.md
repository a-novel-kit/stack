# Releases

A release is a `vX.Y.Z` tag on a repository's `master`, with the GitHub Release and the packages and images it publishes. Merging is not shipping: `master` holds merged work, and a release is what consumers and production receive. A person decides when to release, and the commits since the last release decide its size. Each repository releases on its own; [Versions](/process/versions) covers how a change across repositories lines up.

## Who releases

Anyone with write access can start a repository's release workflow. The cut then waits at the repository's protected `release` environment until a member of `core` or of the repository class's `owners-<class>` team approves it. The person who started the run may approve it, and no bot can. [Roles and access](/process/roles) says who holds which team.

A release only comes from CI. Rulesets that a-novel/infra's GitHub root manages enforce it on the server:

- The `master` ruleset lets only admins and the release App push the version commit to `master`.
- The `tags` ruleset lets only admins and the release App create, move or delete a tag. A tag starts the publishing run, so it is the release decision.
- The `release` environment holds the release App's key. It admits the default branch, the `release/v*` lines, the next major's `v<N>` branch and the `v*` tags.

Nobody pushes a `v*` tag by hand. Admins can bypass every rule here, and that power exists to repair a broken state, never to cut a release. No command releases from your machine, and no repository keeps a `publish.sh` or a `publish:*` script.

## Predict the version

Read the commits since the last release before you run one. On the default branch:

```bash
git fetch --tags origin
last=$(git tag --list 'v*' --sort=-v:refname | head -1)
git log --no-merges --pretty='%s' "$last..origin/master"
```

The highest signal in the range sets the size:

| Commit signal                                                           | Size  |
| ----------------------------------------------------------------------- | ----- |
| a `feat:` subject, a `!` after any type, or a `BREAKING CHANGE:` footer | minor |
| anything else, or nothing since the last tag                            | patch |
| no tag yet for the version in `package.json`: the first release         | minor |
| the release runs on a `v<N>` branch                                     | major |

A type counts on the subject alone, since a squash merge's body repeats its branch's own commits. A `BREAKING CHANGE:` footer counts anywhere in the message. Repositories squash-merge, so the subjects are the pull request titles, and those usually tell enough. Open the pull request when a subject leaves its effect on consumers unclear.

Nobody picks the size. A mislabeled commit, such as a feature typed `fix:`, is fixed by the commit discipline that [Git](/process/git) describes, and no setting overrides it.

A commit range never makes a major. This departs from stock Conventional Commits on purpose: a `!` or a `BREAKING CHANGE:` footer sizes the release to a minor. A break small enough to absorb in a normal release stays one, such as removing a capability that no longer works, dropping a dead action, or tightening a validation. It ships with a migration guide, since it still asks consumers to act. When a break in the range warrants a major, stop and plan one, as [Majors](#majors) describes.

Name the result plainly, with the commits that drove it: "`v1.0.3` → `v1.1.0`, a minor: three `feat:` commits, one of which (#NNN) removes the dead `foo` action".

## Write a migration guide

A migration guide tells a consumer what to do to adopt a release. Release notes list what changed, and the guide says what to do about it. The guide ships in the repository and lives as long as the tag, so the answer never hides in a pull request or a chat thread.

| Release                                                                         | Guide       |
| ------------------------------------------------------------------------------- | ----------- |
| a major                                                                         | required    |
| a minor carrying an absorbable break, such as a removal or a tighter validation | required    |
| a minor that deprecates a path, adds a preferred one, or recommends a change    | recommended |
| a minor that only adds, asking nothing of consumers                             | none        |
| a patch                                                                         | none        |

The recommended row is the subtle one. A compatible release can still ask consumers to move, to a new recommended input, a renamed field with an alias, or a new pattern. When in doubt, ask whether a consumer should change anything to get the full benefit, even though nothing breaks. If so, write the guide.

A branch cannot know the version it ships in, so it writes the guide as `docs/migrations/NEXT.md`, in the same commit as the change. Create the file, or add to it when another branch already started it. The release then names it:

- it renames `NEXT.md` to `vX.Y.Z.md` and puts the version in its title;
- it adds the paragraph under the title to the list in `docs/migrations/README.md`, newest first.

The release refuses a `NEXT.md` without that one-paragraph summary under its title. The index is a list, so a release can extend it without breaking prettier's table alignment; never edit it by hand. Hotfixes name the guide too. A released guide never changes: a correction goes into `NEXT.md`, so the history stays true. One file per release keeps each guide tied to its tag.

Lead with whether the reader must act. Most readers want only that answer, and a clear "No" for a safe minor saves them the rest. Each change then reads as what changed, why, before and after, and its caveats:

````markdown
# Upgrading to NEXT

One-line summary of what changed and why it matters to a consumer.

## Do I need to act?

**Required / Recommended / No**, and the one-sentence reason. If "No",
say why the release is safe to take as-is and stop here.

## Switch bot inputs to client_id

What changed and why. Then the concrete migration, before and after:

```yaml
# before
app_id: ${{ vars.AGENT_BOT_ID }}
# after
client_id: ${{ vars.AGENT_BOT_CLIENT_ID }}
```

Any prerequisite (a new variable, a new permission), whether the old
path still works (deprecated or removed), and how to verify the
migration landed.

## Notes

Anything optional, related follow-ups, or the larger effort this is
part of.
````

Rolling the guide out to every consumer repository is work of its own, often tracked as its own issue.

## Run a release

Run the `release` workflow on `master`, from **Actions** → **release** → **Run workflow**, or from a terminal. A dry run reports the version and tags it would cut, and changes nothing:

```bash
REPO=a-novel/service-json-keys
gh workflow run release.yaml --repo "$REPO" --ref master -f dry_run=true
gh workflow run release.yaml --repo "$REPO" --ref master
```

The run takes three jobs, and the tag it pushes starts a fourth step:

1. **`plan`** computes the version and checks the bump, the doc stamp and the tags. It holds no credential.
2. **`notes`** writes the GitHub Release body to the run summary. Whoever approves the cut reads what ships.
3. **`cut`** waits for the `release` environment's approval, then runs as the release App. It bumps the version files, refreshes the version references in the docs, names a pending `NEXT.md`, commits, and pushes the commit with its tags in one atomic push. It then creates the GitHub Release.
4. **The tag publishes.** The tag's own run publishes what the repository ships, with its attestations: images, npm packages, or both. A service or platform then asks a-novel/infra to pin its new images. A Go library publishes nothing more, since the Go proxy serves the tag.

The release also clears the repository's items waiting for release off [the board](/process/board). For a service or platform, infra's [Release a service](https://github.com/a-novel/infra/blob/master/docs/runbooks/deployments.md#release-a-service) runbook takes over from the pin. A release whose commits announce a breaking change waits there for a maintainer instead of deploying on its own.

Two releases started at once compute the same tag. The first push wins, and the second fails, so a double start never releases twice.

A cross-repository Epic releases through a **release train**, one admin dispatch that runs each repository's own release workflow. [Epics](/sysadmins/epics) covers it.

## Majors

A major is a planned migration on its own `v<N>` branch: a sweep across the codebase, a change of paradigm, a migration large enough to track as an initiative. Every repository follows the same rule, before 1.0 included.

- `N` is exactly the default branch's major plus one. The release refuses any other `N`.
- An admin creates the branch. Changes reach it through reviewed pull requests, since the `release-lines` ruleset guards it like `master`.
- The branch need not contain `master`. A full rebuild may share no history with it, and whatever the branch lacks stays behind on the old line. Compare the two before the cut.
- From major 2 on, every `go.mod` must declare a module path ending in `/v<N>`, or the release refuses to cut.
- Land or close the pull requests into `v<N>` before the cut. Deleting the branch closes them.

Cut the major by running the `release` workflow on the `v<N>` branch:

```bash
gh workflow run release.yaml --repo "$REPO" --ref v2
```

One atomic push makes the branch the new `master`, keeps the old `master` as `v<N-1>`, deletes the `v<N>` name and tags `vN.0.0`. The push fails if `master` moved since the run started, so a racing merge is never lost. The cut does in one push what [Promote a branch](/sysadmins/promote-branch) does by hand.

## Release proof

A version proves its origin only through its release proof. The rulesets guard the release, never the package registries: GitHub Packages lets any workflow run of a repository write that repository's packages, whatever its branch. A branch can therefore publish an npm version, or push and move an image tag.

The proof has two parts:

- an attestation over the version's bytes, signed in the publishing run that the version's tag started;
- an immutable GitHub Release of that tag, made by the release App.

A branch run's attestation names its branch, and only a release makes the tag and the Release. The auto-approver merges a first-party update only with that proof, and production deploys an image only with it. [Respond to a compromise](/sysadmins/respond-to-compromise#package-versions) shows how to check a version by hand.

## Hotfix a released line

A **hotfix** fixes a released line without shipping what has landed on `master` since. The fix lands on `master` first, through its normal pull request. A **backport** then carries it onto the released line, and merging the backport cuts the patch. `master` is never rewritten and never receives a backport. A hotfix covers one repository; a bug across repositories is an Epic, run fast.

Nothing rolls a release back. Infra refuses a pin that lowers a version, so a bad release is fixed forward, and the hotfix is the fast path:

- **Skip the hotfix when `master` holds nothing unreleased** since the deployed release. A normal patch release ships the fix with one review less. The hotfix run says so when it applies.
- **A hotfix deploys only on the deployed line or a newer one.** A patch to an older line than the one infra pins reads as a lower version, and infra refuses it.
- **A pending newer release swallows the hotfix's pin.** Infra keeps one pin pull request per repository, at the newest release it saw. While a newer release's pin is still open, the hotfix folds into it and never deploys alone. Close that pull request first.

### The terms

- **Baseline**: the latest tag on the line to fix, such as `v1.4.2` for line `1.4`.
- **Release line**: the `release/vX.Y` branch, created from the baseline the first time the line needs a fix. It holds released code and backports only, and its head is always its latest patch. The `release-lines` ruleset protects it like `master`: a pull request, one approval, a squash merge and `master`'s required checks. Only admins and the release App write to it directly.
- **Backport**: a pull request into a release line, carrying a fix in the form that line's code needs, titled `<fix subject> [vX.Y]`. Its checks run against the released code, so a fix that leans on unreleased code fails before it ships.
- **Cut**: merging a backport runs the hotfix cut behind the `release` environment, as the release App. It rehearses with no credential and writes the patch's notes to the run summary, then waits for approval. It bumps the patch and pushes the commit to the line with the `vX.Y.(Z+1)` tag. The Release is never marked "Latest", so a patch to an old line leaves a newer release in place. The tag runs the line's own publishing jobs.
- **Retract**: a `retract vX.Y.Z` directive in a later release of a Go module, which makes `go get` skip a bad version. The tag itself stays.

### Ship a hotfix

1. Land the fix on `master` through its normal pull request.
2. Run the repository's `hotfix` workflow. Only admins may, and `dry_run` defaults to on. Give the `X.Y` line and the fix's commits on `master`, oldest first. A commit missing from `master` fails the run before it creates anything. Each fix becomes its own backport.

   ```bash
   REPO=a-novel/service-json-keys
   LINE=2.10
   FIX="<commit of the fix on master>"
   gh workflow run hotfix.yaml --repo "$REPO" \
     -f line="$LINE" -f fix_refs="$FIX" -f dry_run=false
   ```

   The first hotfix of a line creates `release/vX.Y`, which waits for a `release` environment approval. An empty `fix_refs` only prepares the line, for a fix `master` does not need: branch from `release/vX.Y` and open that backport by hand.

3. A fix that does not apply cleanly opens nothing. A rename on `master` that the line lacks is a typical cause. The run opens an escalation ticket with the commands to write the line's form of the fix: cherry-pick it, resolve the conflicts against the released code, and open the pull request into `release/vX.Y`.
4. A backport that carries the fix unchanged merges itself: the Dependencies App opens it, and the Agent App approves and queues it, since it carries the fix's review from `master`. A backport git had to fit to the line's code needs a person's review.
5. Approve the cut at the `release` environment. Backports merged together cut one patch.

For a service, infra's [Fix a bad release](https://github.com/a-novel/infra/blob/master/docs/runbooks/deployments.md#fix-a-bad-release) runbook follows the patch to production.

A backport never receives a required check that `master` added after the line's tag, so an admin merges past that check. Nothing reminds anyone of a backport left open: merge it once it is approved. The hotfix path ignores the `AGENT_KILL_SWITCH` that halts the rest of the automation, so an emergency patch can always ship; the admin check and the `release` environment guard it instead. A line cut before its repository split its release into `plan`, `notes` and `cut` lacks the publishing jobs on its tags, so its patches publish nothing.

## Fix a vulnerability under embargo

When a fix cannot be public before its release:

1. Work on it under a draft GitHub security advisory, in a temporary private fork. A private fork inherits none of the organization's secrets or runners, so no CI runs there and nothing leaks.
2. Coordinate the disclosure, as the organization's security policy sets out ([a-novel](https://github.com/a-novel/.github/blob/master/SECURITY.md#disclosure-policy), [a-novel-kit](https://github.com/a-novel-kit/.github/blob/master/SECURITY.md#disclosure-policy)).
3. Land the fix on `master` and its backport back to back, cut the patch, and publish the advisory at the same time.
4. Retract the vulnerable versions in a later release.

`master` carries the fix before the patch exists, so no later release can ship the hole again.

## Deep dive: what a cut changes

The cut edits the repository before it commits:

- It sets the new version in every `package.json` that carries one, workspace members included.
- It rewrites the repository's own Go modules where they require each other, to the new version.
- On the default branch, it moves every reference to the repository's own actions, `<org>/<repo>/...@vX.Y.Z`, in YAML files to the new tag.
- When the repository has a `prepublish:doc` script, it runs it. The script calls `a-novel publish stamp` to refresh the version references in the README and the OpenAPI file.

The push carries the root tag `vX.Y.Z` plus one `<dir>/vX.Y.Z` tag per Go sub-module. GitHub starts no workflow for a push of more than three tags, so a repository keeps at most two Go sub-modules.

## Deep dive: a tag without its Release

The cut pushes the tag, then creates the GitHub Release. When GitHub fails that second call, the tag exists alone. No workflow creates a Release for an existing tag, and production deploys an image only with its Release, so that tag's images never deploy.

Cut the next patch from the same `master`. A release with no commit since the last tag sizes as a patch, and its generated notes cover both versions: genai v0.10.0 lost its Release this way, and v0.10.1 shipped its content.
