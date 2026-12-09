# Halt or roll back an Epic

An Epic lands whole across its repositories, and the board recovers most partial landings on its own, as [The board](/process/board#why-an-epic-lands-whole) describes. These steps are the operator's side: halting the automation, pausing one Epic, finishing a partial landing, rolling an Epic back and releasing it. The halt, the rollback and the release take an admin role, and the pause takes triage access. A developer who meets an incident reports it to core instead. Every write step honors the kill switch and the pause label.

## Terms

- **INV-1**: the atomic-landing rule. An Epic's pull requests land together or not at all. A rollback's `reason` input says how the landed part violates it, and the rollback Epic's body records that it did.
- **Activation snapshot**: the member set the merge-gate freezes into the Epic's body once the set has held merge-ready for two minutes. From then on it is the set. A live label search cannot hold it: GitHub keeps no index of "ever carried label X", so a de-labelled pull request would drop out and the survivors would read as a clean landing. The snapshot names members without authorizing them. Every pull request it names must carry `epic:<N>`, now or in this wave's label history, or the sweep decides nothing for the whole Epic, freeze included. When the sweep reports an unlabeled member, check who edited the Epic's body.
- **Wave**: one frozen set landing. A pull request labeled after the freeze joins the next wave.
- **Grace window**: the 45 minutes after a wave's first merge during which the sweep re-arms a stray member's auto-merge instead of freezing the Epic.
- **Receipt**: the tag a release train cut in a repository, recorded on the Epic.
- **Blast cap**: the most repositories one Epic's freeze or rollback may span, 5 by default. A wider freeze still posts, and the sweep ends red. A wider rollback aborts.

## Halt everything

The `AGENT_KILL_SWITCH` organization variable halts the Agent automation of a whole organization at once. The merge-gate then fails on every pull request, so nothing merges. Board writes, auto-merge, the freeze, the rollback and the release train refuse to act. The hotfix path keeps running, so a patch can still ship.

```bash
gh auth refresh -h github.com -s admin:org
for ORG in a-novel a-novel-kit; do
  gh variable set AGENT_KILL_SWITCH --org "$ORG" --visibility all --body on
done
gh auth refresh -h github.com --remove-scopes admin:org
```

Lift it the same way with `--body off`. The next sweep repairs whatever piled up. The switch fails safe: only an explicit off value (`off`, `false`, `no`, `disabled`, `0` or empty) lets the automation run, so a mistyped value halts it.

The switch is a cooperative flag that the workflows read, not a security boundary. A leaked App key needs the App's key rotated, as [Respond to a compromise](./respond-to-compromise) describes.

## Pause one Epic

Add the `automation:paused` label to the Epic issue. The merge-gate holds its members, and the freeze and the rollback skip it, while every other Epic keeps moving. Remove the label to resume.

```bash
ORG=a-novel-kit
EPIC=42
gh issue edit "$EPIC" --repo "$ORG/.github" --add-label automation:paused
```

The pause is best-effort: when a read of the label fails, the pass ignores it. Use the kill switch for a hard halt.

Removing `epic:<N>` from a pull request does not pull it out of a landing that has started, since the snapshot keeps it a member. Pause the Epic instead.

## Recover a partial landing

The sweep handles most partial landings. It freezes the members still open, so none of them lands, and it re-arms any stray that can still land within the grace window. Step in when:

- **A stray cannot land**, from a conflict or a failing check. Its siblings stay frozen. Fix the stray and let it re-enter the merge queue: the next sweep that finds the Epic whole lifts the freeze. If the landed part is broken, roll the Epic back.
- **The freeze spans more repositories than the blast cap**, and the sweep ends red. A freeze that wide almost always means a mis-scoped Epic. It still posts, so check the Epic's membership before anything else.

Never re-run a frozen check or turn auto-merge back on to force a member through.

## Roll back an Epic

A rollback reverts what an Epic landed, when the landed part cannot stay. It runs from the organization's `.github` repository, for an admin of that repository, and asks for a typed confirmation, `revert-epic-<N>`. Always run it dry first: the default dry run prints the reconstructed ledger and the planned reverts, and writes nothing.

```bash
ORG=a-novel-kit
EPIC=42
REASON="The landed client breaks every session refresh"
gh workflow run epic-rollback.yaml --repo "$ORG/.github" \
  -f epic_number="$EPIC" -f confirm="revert-epic-$EPIC" \
  -f reason="$REASON"
```

Read the plan in the run's summary, then run it live with `-f dry_run=false`. The live run:

1. Rebuilds the ledger of the current wave's merged members. Earlier waves landed whole, so it leaves them alone.
2. Reverts each squash merge newest first, with one revert pull request per repository, grouped under a new rollback Epic, `epic:<M>`.
3. Labels Epic N `rolled-back`, and returns each reverted Task to Ready on the board.

The App that wrote the reverts cannot approve them, so the wave waits for a person. Review and approve each revert pull request: the merge-gate then lands them together, like any Epic.

- **A revert that conflicts** opens a draft placeholder instead, which holds the whole wave until you finish it by hand. No rollback lands in part.
- **A ledger wider than the blast cap** aborts the run before any revert. Raise `max_rollback_repos` only for a rollback you know is that wide.

A rollback never rewrites history. Each revert is a new commit, so a mistaken rollback can itself be reverted. Land or close any member of Epic N still open: the next pull request labeled `epic:<N>` then retires the rolled-back wave, and the Epic can carry a new one.

## Release an Epic

The release train releases every repository an Epic landed in, from one dispatch in the organization's `.github` repository, for an admin of that repository. The default dry run rehearses each repository's release and cuts nothing.

```bash
ORG=a-novel-kit
EPIC=42
gh workflow run release-train.yaml --repo "$ORG/.github" \
  -f epic_number="$EPIC"
```

Then run it live with `-f dry_run=false`. Each repository's release sizes itself and runs in any order, since the Epic landed whole. A live cut waits up to an hour at the repository's `release` environment, and the run's summary links it. Core or the repository's owners approve it there.

A cut nobody approved in time is pending, not failed. Approve it, then dispatch the train again to record its receipt. A new dispatch skips every repository whose live tags show the Epic already shipped, so it cuts only what is missing. A tag with no published Release behind it is a botched cut: the train flags it, and it needs a repair by hand, as [Releases](/process/releases) describes.

## Deep dive: the merge queue

The queue validates a **merge group**, a synthetic `gh-readonly-queue/<base>/pr-<N>-<sha>` ref, rather than the pull request itself. The group has no author and no labels, so every exemption tied to the pull request disappears there. A ruleset bypass for a bot is one such exemption: the base branch's required checks apply to the group in full.

GitHub cannot scope a required check to pull requests only. A flaky third-party check therefore cannot be exempted for the queue: drop it as a required check, and read its result from inside a check you control.

When a group sits pending, compare the two APIs that report checks: `commits/<sha>/check-runs` for Actions jobs, and `commits/<sha>/status` for third-party statuses. A green job list beside an empty status list means the provider never reported back. The group then waits on a status that never arrives, and blocks every pull request queued behind it until the queue's timeout expires.
