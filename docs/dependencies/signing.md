# Commit signing

Every repository requires signed commits, and protected branches refuse anything else. Git signs them with the SSH key from the [GitHub](./github#create-an-ssh-key) page.

Skip this page if your commits already show **Verified** on GitHub. The first block names the key to sign with. Change its path if you registered another key.

## Configure Git

:::tabs key:shell
== Linux / macOS

```bash
SSH_KEY="$HOME/.ssh/id_ed25519.pub"
git config --global gpg.format ssh
git config --global user.signingkey "$SSH_KEY"
git config --global commit.gpgsign true
git config --global tag.gpgsign true
```

== Windows

```powershell
$SshKey = "$HOME\.ssh\id_ed25519.pub"
git config --global gpg.format ssh
git config --global user.signingkey $SshKey
git config --global commit.gpgsign true
git config --global tag.gpgsign true
```

:::

## Register the key for signing

GitHub checks signatures against signing keys only. Register your key again, as a signing key:

:::tabs key:shell
== Linux / macOS

```bash
gh auth refresh -h github.com -s admin:ssh_signing_key
gh ssh-key add "$SSH_KEY" --type signing --title "$(hostname)"
gh auth refresh -h github.com --remove-scopes admin:ssh_signing_key
```

== Windows

```powershell
gh auth refresh -h github.com -s admin:ssh_signing_key
gh ssh-key add $SshKey --type signing --title $env:COMPUTERNAME
gh auth refresh -h github.com --remove-scopes admin:ssh_signing_key
```

:::

## Check a signature

Trust your key locally, then sign a test commit:

:::tabs key:shell
== Linux / macOS

```bash
mkdir -p ~/.config/git
echo "$(git config user.email) namespaces=\"git\" $(cat "$SSH_KEY")" >> ~/.config/git/allowed_signers
git config --global gpg.ssh.allowedSignersFile ~/.config/git/allowed_signers
cd "$(mktemp -d)"
git init -q
git commit -q --allow-empty -m "test: signing"
git log --show-signature -1
```

== Windows

```powershell
New-Item -ItemType Directory -Force "$HOME\.config\git" | Out-Null
Add-Content "$HOME\.config\git\allowed_signers" "$(git config user.email) namespaces=`"git`" $(Get-Content $SshKey)"
git config --global gpg.ssh.allowedSignersFile "$HOME\.config\git\allowed_signers"
Set-Location (New-Item -ItemType Directory (Join-Path ([IO.Path]::GetTempPath()) (New-Guid)))
git init -q; git commit -q --allow-empty -m "test: signing"; git log --show-signature -1
```

:::

The log shows `Good "git" signature`, and GitHub marks your next push **Verified**.

## Keep commits signed

GitHub's **Update branch** button rewrites commits without your key, and the repositories refuse the result. Rebase locally instead:

```bash
git fetch origin
git rebase origin/master
git push --force-with-lease
```

A rebase or a cherry-pick signs again every commit it replays. [Git](/process/git) keeps a pull request to one commit per review round, which keeps that cheap.

`commit.gpgsign` reaches every repository on your machine, scratch repositories and test suites that commit included. Those sign with your key too, and fail when it is unavailable. Turn signing off for them:

```bash
git -c commit.gpgsign=false commit -m "test: scratch"
```

A test suite that runs git itself takes the same setting from its environment:

```bash
GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=commit.gpgsign \
  GIT_CONFIG_VALUE_0=false go test ./...
```
