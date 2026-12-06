# Credit AI co-authors

A commit an AI agent helped write credits the agent as a co-author, so a reader of the history sees which work an agent took part in. The person stays the commit's author and committer, and stays accountable for it. The credit names a real GitHub account the agent's provider controls, which a registry in the stack lists after review.

## The rule

- **The person is the author and the committer.** The agent appears only in a `Co-authored-by:` trailer.
- **Credit the agent product that did the work**, not the company behind its model. A Mistral model running inside another coding agent is credited to that agent.
- **Credit only a verified identity.** The trailer's email must resolve to the provider's own GitHub account, as the registry records it. An agent with no verified identity gets no trailer.
- **Credit material work only.** Leave the trailer out when the agent only inspected or reviewed the change, formatted a message you wrote, or did nothing the commit contains.

## Write the trailer

Put the trailer after one blank line, at the end of the message, with the exact token `Co-authored-by:`. Each co-author takes its own line, with no blank line between them:

```text
feat(dao): add soft-delete repository for key revocation

Co-authored-by: Claude Opus 4.8 (1M context) <noreply@anthropic.com>
```

The display name is the registry's `label` for the agent, followed by the exact model name when the agent reports it reliably. Never guess a model name. GitHub links the co-author by the email, so the model in the name shows which model worked without breaking the link:

```text
Co-authored-by: Codex GPT-5.6 Sol <noreply@openai.com>
Co-authored-by: gemini-cli Gemini 3.5 Pro <218195315+gemini-cli@users.noreply.github.com>
```

The squash merge keeps every trailer of the branch in the landed commit, as [Git](/process/git) describes.

## The registry

`.agents/skills/attribute-ai-commits/references/providers.json` lists the mainstream coding and code-review agents as of its `as_of` date. Each entry is either:

- **`verified`**, with the agent's `label`, its `email`, its `github_login` and the evidence that links them;
- **`unavailable`**, with the `reason` no valid identity exists and the evidence of the search. Such an agent gets no trailer.

Read an agent's entry, or check the whole file, with the registry script:

```bash
SCRIPT=.agents/skills/attribute-ai-commits/scripts/coauthor-registry.mjs
node "$SCRIPT" lookup claude
node "$SCRIPT" list
node "$SCRIPT" validate
```

`lookup` exits `0` for a verified agent, `2` for an unavailable one, `3` for one the registry does not list, and `1` on an error.

The registry is reviewed once and then trusted: an entry is not checked again on each commit. Correct or retire one through another reviewed change to the file.

## Register an agent

An agent missing from the registry joins it through a pull request on the stack, which only its writers can open. The review of that pull request is the trust boundary, so it checks the evidence, never only the script's verdict.

1. **Find the agent's co-author identity** in its provider's official documentation and repositories, and on GitHub. Never borrow another provider's account or bot.
2. **Prove the email reaches the provider's account.** A numeric `users.noreply.github.com` address holds the account's ID and login, which must match. A provider-domain address needs a public commit where GitHub links that email to the account.
3. **Verify it with the script**, which exits `0` only when the identity resolves to the expected account, and prints the entry to add:

   ```bash
   node .agents/skills/register-ai-agent/scripts/verify-coauthor.mjs \
     --agent devin --label 'Devin' --github-login '<login>' \
     --email '<email>' --proof-commit '<commit URL>'
   ```

   It stores the proof commit's hashes in split fragments, so secret scanners do not mistake a public commit ID for a credential.

4. **Add the entry** to the registry, set its `as_of` to today and run `validate`. When a diligent search finds no valid identity, add an `unavailable` entry instead, with its aliases, reason, evidence and the date. Never register an email that only looks plausible.
5. **Open the pull request**, on its own `docs/skills/register-<agent>` branch or inside the feature's pull request when one is open.

Use the new identity only once its entry exists on your branch. Never rewrite a published commit to add a credit.
