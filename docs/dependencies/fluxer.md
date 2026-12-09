# Fluxer

Fluxer is where the team syncs and talks. Public channels are open to the whole community, for questions and non-technical reports. Private channels hold the team's work.

## Join

Create a [Fluxer account](https://fluxer.com/register). Then accept the [community invite](https://fluxer.gg/zrf7UIAg), in the browser or the [desktop app](https://fluxer.com/download).

## Get enrolled

Introduce yourself in the community channels, get to know the team, and share what you want to work on. A project member then enrolls you. You get the `developers` or `ops` role, which opens the private working channels, and access to the GitHub repositories you work on.

### Link your accounts

Enrollment links your GitHub and Fluxer accounts, so CI can mention you on Fluxer. Send a project member these two values in a direct message:

- **Your GitHub username**, shown in your profile's address: `github.com/<username>`.
- **Your Fluxer user ID**, a long number rather than your display name. Click your avatar at the bottom left and choose **Copy user ID**.

The link between your two accounts is private. It is stored encrypted in the team's secrets manager, read only by the CI account that mentions you, and masked in every log. Your main accounts are safe to use. If you would rather keep A-Novel apart from them, you can create dedicated GitHub and Fluxer accounts instead.

## Answer an alert

CI posts each organization's alerts under **Devs Monitoring**, in three feeds: `<org>-ci`, `<org>-dependencies` and `<org>-security-audit`. A repository's maintainers answer its alerts in `<org>-ci` and `<org>-dependencies`, and admins answer the private `<org>-security-audit` feed. Mark each alert with a reaction everyone can read at a glance:

| Reaction | Meaning                                       |
| -------- | --------------------------------------------- |
| 👀       | Under investigation; remove it once you reply |
| ✅       | A change fixed it                             |
| ❌       | It was transient, or needed no fix            |

Reply to the alert with its cause and a link to the pull request that fixed it. Link the fix itself, never the dependency bumps that carried it to other repositories.

- **A transient failure** gets its explanation and no link.
- **An external cause** links whatever already tracks it: a status-page incident, an upstream issue or a release to watch. GitHub, npm and Docker report incidents on [githubstatus.com](https://www.githubstatus.com), [status.npmjs.org](https://status.npmjs.org) and [dockerstatus.com](https://www.dockerstatus.com).
- **A dependency thread** that already shows the bot's **Merged** or **Closed** post needs no reply.
- **A duplicate alert** of the same run gets the reaction only.
- **A `security-audit` alert** reads as [Audit-log alerts](/sysadmins/audit-alerts#read-an-alert) explains: an alert nobody expected is a possible compromise.
