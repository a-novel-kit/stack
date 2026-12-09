# Audit-log alerts

An audit-log entry that can hand someone access, weaken a protection or push past a rule reaches its organization's private `<org>-security-audit` Fluxer channel within half an hour. Admins answer each alert: an expected one gets an ignore rule if it recurs, and an unexpected one starts the compromise runbook. This page covers what alerts, how to read an alert and how to keep the feed quiet and alive.

## What alerts

The watched actions are a fixed list in kit/workflows' `generic-actions/collect-audit-alerts/collect.mjs`, by family:

- pushes past a rule, and changes to rulesets, branch protections and environments;
- members, collaborators, teams and roles;
- keys, hooks, Apps, OAuth Apps, tokens and self-hosted runners;
- the organization's security settings: two-factor, SAML, IP allow lists and push protection;
- repositories created, deleted, transferred or made public, and a workflow disabled.

Git events, workflow runs and package versions stay out: they carry no ref or actor, or grant nothing.

A run with alerts posts once, in red, titled `<N> audit-log alerts in <org>` and linking the organization's audit log. Alerts that share an action, an actor and a target, such as one change in nine repositories, read as one line. A public repository's run summary is public, so it holds counts only: entries read, alerting and fresh, and what each ignore rule hid. The alerts themselves reach only Fluxer, since an entry such as `hook.create` holds a webhook URL in clear.

| Piece                                        | Where                                                                                        |
| -------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Engine: `notify-audit-run.yaml`              | kit/workflows, reading through `generic-actions/collect-audit-alerts`                        |
| Caller and ignore rules: `notify-audit.yaml` | Each organization's `.github` repository, dispatched only                                    |
| Clock: every 30 minutes, at :11 and :41      | `github_dispatch_schedules` in infra's `bootstrap/github-dispatch.tf`                        |
| Channel: the `SECURITY_WEBHOOK` secret       | A repository secret of each `.github` repository, the webhook of that organization's channel |
| Ping: the `TOKEN_EXPIRY_ADMIN` secret        | The admin who triages token expiry                                                           |

The Agent App reads the log with an installation token holding organization **Administration: read** and nothing else. The default token reads the runs.

## Read an alert

An alert reads as two lines. The first names the action, the actor and the targets, such as the branch and the override codes. The second names the repositories, the earliest time, the token type and a short label for the user agent:

| Label                                          | Means                                         |
| ---------------------------------------------- | --------------------------------------------- |
| `Chrome on Linux`, `Safari on iOS`             | A person in a browser                         |
| `GitHub CLI v2.102.0`                          | The GitHub CLI, the admin's tool for runbooks |
| `Go-http-client/2.0`, `curl/8.5.0`, `octokit…` | A script, through a known library or tool     |
| `terraform-provider-github/6.6.0`              | Any other client, by its first product token  |
| `unrecognized agent`                           | An agent with no product token at its start   |

The label copies at most 60 characters of product tokens from the agent, so no client-written text renders as a link. The audit log, which the post links, keeps the raw value, and the ignore rules match that raw value.

An admin's own action can alert, such as a member added in the browser or a push past the merge queue. An alert nobody expected is a possible compromise: follow [Respond to a compromise](./respond-to-compromise), which freezes production, cuts the account off, then investigates with the account's login.

## Ignore a routine shape

A routine shape gets an ignore rule in the `ignore:` JSON list of the organization's `.github` `notify-audit.yaml`. A shape both organizations produce goes in both callers, each with its own organization's bots: `anovelbot-*` logins and App IDs in `a-novel`, `anovelkitbot-*` in `a-novel-kit`.

```json
{
  "reason": "Renovate tries a direct merge, which the merge queue refuses",
  "actor": "^anovelbot-dependencies\\[bot\\]$",
  "action": "^protected_branch\\.rejected_ref_update$",
  "branch": "^refs/heads/master$"
}
```

- **A rule needs a `reason` and at least one pattern.** Otherwise the engine refuses the whole list, and the run fails before reading the log.
- **Each other key names a top-level field** of the audit-log entry, and its value is a regular expression the field must match. A list field matches as its sorted values joined by commas, and a missing field as the empty string, so `"overridden_codes": "^$"` requires no override.
- **An entry is hidden only when every pattern of a rule matches.** Anchor each pattern with `^` and `$`, and pin the actor, the token type (`programmatic_access_type`) and the exact override codes, so a rule hides one shape and nothing near it.
- **`user_agent` and `referrer` come from the client.** Use them only to narrow a rule that already pins the actor and the token type.
- **Read the fields from a real entry**, with the `audit` function of the compromise runbook's [investigation](./respond-to-compromise#investigate), filtered to the action.
- **Delete a rule that keeps matching nothing.** The run's step summary counts what each rule hid.

The admin's GitHub CLI still sets an environment's secrets by hand, such as a release key, as the runbooks do. One rule hides that shape: the admin's login, an OAuth token, a GitHub CLI user agent and an `environment.*` action. Everything else the admin's token touches alerts.

## When the feed stops

`notify-audit` cannot report its own silence: a broken dispatch, a revoked App key or a disabled workflow stops it without a post. The hourly `notify-stuck` run in each `.github` repository watches it. Its `watch-audit` job reads the last successful `notify-audit.yaml` run, and posts once to the security channel when that success turns 2 hours old, four missed runs. The watch runs only when its caller passes `security_webhook`.

Every timed workflow shares the organization's dispatch token, so a lapsed token stops the watch too. `token-expiry` warns days before the token expires.

## Deep dive: window and deduplication

GitHub indexes some audit-log entries late. Each run therefore reads from one hour before the caller's previous successful run, the overlap, to the present. A first run reads the last hour. An entry indexed more than an hour late falls before every window and never alerts.

The overlap rereads alerts the previous run posted. Each run uploads the `_document_id` of every alert in its window as its `notify-audit-seen` artifact, kept one day, and the next run skips those. A lost artifact warns in the run, and its alerts may post again.

The caller's concurrency group runs one poll at a time. A post Fluxer refuses fails the run, so the next run reads from the last success and posts the alerts again: a duplicate, never a loss.
