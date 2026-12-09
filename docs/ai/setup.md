# Set up an agent

An agent loads the team's conventions from its workspace root: `AGENTS.md` and the skills in `.agents/skills`. Make the stack root its workspace, `~/git-projects/a-novel` by default. Each repository below the stack root is a separate checkout. An agent started inside one never sees the conventions.

The team works mostly with Claude Code and Codex. Any agent that loads these conventions works too, such as the others below.

## Claude Code

### Install

For the terminal, skip to [Open the workspace](#open-the-workspace) if this prints a version:

```bash
claude --version
```

:::tabs key:shell
== Linux / macOS

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

== Windows

```powershell
winget install --id Anthropic.ClaudeCode -e
```

:::

The [desktop app](https://claude.ai/download) includes Claude Code. The [VS Code extension](https://code.claude.com/docs/en/vs-code) installs from its marketplace, and the [JetBrains plugin](https://code.claude.com/docs/en/jetbrains) runs the terminal version.

### Open the workspace

In a terminal, start it in the stack root, wherever you put it:

```bash
a-novel claude
```

In the desktop app's **Code** tab, select **Local**, then **Select folder**, and choose the stack root. In VS Code or JetBrains, open the stack root as the project.

Sign in on first launch. The team uses the most capable model and the Explanatory output style.

## Codex

### Install

For the terminal, skip to [Open the workspace](#open-the-workspace-1) if this prints a version:

```bash
codex --version
```

:::tabs key:shell
== Linux / macOS

```bash
curl -fsSL https://chatgpt.com/codex/install.sh | sh
```

== Windows

```powershell
irm https://chatgpt.com/codex/install.ps1 | iex
```

:::

The [Codex app](https://learn.chatgpt.com/docs/app) and the [IDE extension](https://learn.chatgpt.com/docs/codex/ide) install from their own pages.

### Open the workspace

In a terminal:

```bash
codex --cd ~/git-projects/a-novel
```

In the app, open the stack root as a project. Codex reads `AGENTS.md` and skills from the project's primary folder only. If you add folders, keep the stack root primary with **Edit project** → **Make primary**. In the IDE extension, open the stack root as the project.

Sign in on first launch.

## GitHub Copilot

In VS Code, open the stack root with **File** → **Open Folder**. Copilot's agent reads `AGENTS.md` and the skills from there.

For the terminal, install the [Copilot CLI](https://docs.github.com/en/copilot/how-tos/set-up/install-copilot-cli), start it from the stack root, and trust the folder when it asks:

```bash
npm install -g @github/copilot
cd ~/git-projects/a-novel
copilot
```

## Cursor

[Download Cursor](https://cursor.com/download), then open the stack root with **File** → **Open Folder**. Its agent reads `AGENTS.md` and the skills from there.

## Antigravity CLI

Antigravity CLI is Google's terminal agent.

:::tabs key:shell
== Linux / macOS

```bash
curl -fsSL https://antigravity.google/cli/install.sh | bash
```

== Windows

```powershell
irm https://antigravity.google/cli/install.ps1 | iex
```

:::

Start it from the stack root, and confirm the workspace trust prompt:

```bash
cd ~/git-projects/a-novel
agy
```

## OpenCode

OpenCode is an open-source terminal agent that works with your own model provider:

```bash
npm install -g opencode-ai
opencode ~/git-projects/a-novel
```

## Let your agent read Fluxer

Agents read and post on [Fluxer](/dependencies/fluxer) through the community's bots: the Reader reads, and the Writer also posts and reacts. Ask [core](/process/roles) for the token your agent needs, then store it once, typing the value when asked:

```bash
a-novel secrets set FLUXER_READER_TOKEN
```

Store a Writer token as `FLUXER_WRITER_TOKEN` instead. Your agent can then read a message link you share. It posts only what you ask, and shows you a message it drafted before sending it.
