---
name: register-ai-agent
description: >
  Verify and register a GitHub-linked AI co-author through a PR. Use only for a missing identity
  reported by attribute-ai-commits or an explicit registration request.
---

# Register AI Agent

Register only the current missing agent. Never guess another provider's account or use another
provider's bot. The registry review is the trust boundary.

## Read first

| When you                                     | Read                                                                                         |
| -------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Find, prove and register an agent's identity | [Credit AI co-authors: register an agent](../../../docs/ai/attribution.md#register-an-agent) |
| Write a registry entry                       | [Credit AI co-authors: the registry](../../../docs/ai/attribution.md#the-registry)           |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Agent process

1. Search official provider documentation, official repositories, and GitHub for the agent's
   canonical co-author identity, then verify the candidate:

   ```bash
   node <skill-dir>/scripts/verify-coauthor.mjs \
     --agent <agent> \
     --label '<display label>' \
     --github-login '<login>' \
     --email '<email>' \
     [--proof-commit '<github-commit-url>']
   ```

2. Add the emitted entry, or an `unavailable` entry, to the sibling
   `attribute-ai-commits/references/providers.json`, update its `as_of` date, and validate it:

   ```bash
   node <skills-dir>/attribute-ai-commits/scripts/coauthor-registry.mjs validate
   ```

3. Commit, push and open the PR as the page describes. The registry lives in `a-novel-kit/stack`,
   which takes PRs only from its writers ([check-access](../check-access/SKILL.md)). Without Write
   there, report the verified entry to the developer and commit without the trailer.
4. Use the new identity only once its entry exists on the branch. Never rewrite published commits to
   add attribution.
