# Fluxer bots

Two bots let members' AI agents use the Fluxer community through Fluxer's API. The A-Novel Reader reads and never posts. The A-Novel Writer reads too, and posts the messages and reactions a member asks for. Core sets them up once and hands each token to the members who need it. The `developers` role grants neither, and the notification feeds post through webhooks, apart from the bots.

## Create the bots

In Fluxer's **User Settings** (the cog, bottom left) → **Applications & bots**, each bot is an application with **Public bot** off. The token to hand out is its **Bot token**, under **Secrets & tokens**.

## Invite them

Invite each bot with its own permissions. Open its link, pick the community and approve, which takes the Manage Community permission. Never grant Administrator: it bypasses every channel's permission overrides.

```text
https://fluxer.com/oauth2/authorize?client_id=<app-id>&scope=bot&permissions=66560
https://fluxer.com/oauth2/authorize?client_id=<app-id>&scope=bot&permissions=274877975616
```

The first link is the Reader's: View Channels and Read Message History. The second is the Writer's, which adds Send Messages, Send Messages in Threads and Add Reactions.

## Open private channels to them

Private channels hide from `@everyone`. Add the bot's role to each private channel it should read or post in, with the permissions above. A bot missing Read Message History on a channel sees it as empty, without an error. A Writer missing a send or reaction permission gets a `403 MISSING_PERMISSIONS` there.

## Hand out the tokens

The Reader token goes to more members than the Writer's, and a Writer holder needs no Reader token. Send each token privately. The member stores it once, as [setting up an agent](/ai/setup#let-your-agent-read-fluxer) shows.

Resetting a bot token under **Secrets & tokens** cuts off every member who holds the old one. Hand the new token to the members who keep access.
