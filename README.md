# a-novel stack

The backbone of A-Novel development: one workspace and one CLI for every project across the [`a-novel`](https://github.com/a-novel) and [`a-novel-kit`](https://github.com/a-novel-kit) organizations.

[![X (formerly Twitter) Follow](https://img.shields.io/twitter/follow/agorastoryverse)](https://twitter.com/agorastoryverse)
[![Fluxer](https://img.shields.io/badge/Fluxer-Agora-blue?logo=fluxer)](https://fluxer.gg/zrf7UIAg)

<hr />

![GitHub go.mod Go version](https://img.shields.io/github/go-mod/go-version/a-novel-kit/stack?filename=cli/go.mod)
![GitHub repo file or directory count](https://img.shields.io/github/directory-file-count/a-novel-kit/stack)
![GitHub code size in bytes](https://img.shields.io/github/languages/code-size/a-novel-kit/stack)

![GitHub Actions Workflow Status](https://img.shields.io/github/actions/workflow/status/a-novel-kit/stack/main.yaml)

## Install

The CLI runs on Linux, macOS, or WSL2 on Windows, and needs:

- [Git](https://git-scm.com)
- [GitHub CLI](https://cli.github.com)
- [Go](https://go.dev)
- [Node.js](https://nodejs.org) and [pnpm](https://pnpm.io)
- [Podman](https://podman.io) and [podman-compose](https://github.com/containers/podman-compose) 1.6.0 or newer
- For sysadmins: [Google Cloud CLI](https://cloud.google.com/sdk/docs/install) and [OpenTofu](https://opentofu.org/docs/intro/install/)

Install the CLI:

```bash
go install github.com/a-novel-kit/stack/cli/cmd/a-novel@latest
```

Then set up your workspace:

```bash
a-novel core setup
a-novel core sync
```

Run `a-novel run ui` to see every service. An AI agent that reads `AGENTS.md`, such as [Claude Code](https://code.claude.com/docs/en/overview) or [Codex](https://learn.chatgpt.com/docs), follows the team's conventions when you open it at the stack root. The [developer guide](https://a-novel-kit.github.io/stack/) walks through each tool and the everyday work.

## Documentation

[`cli/README.md`](cli/README.md) is the CLI reference.

## Contributing

Set up your machine with the [developer guide](https://a-novel-kit.github.io/stack/), then read [CONTRIBUTING.md](./CONTRIBUTING.md).
