---
name: attribute-ai-commits
description: >
  Attribute AI contributions when writing, amending, or reviewing commit messages. Use the verified
  repository registry; delegate missing identities to register-ai-agent.
---

# Attribute AI Commits

Keep the human as Git author and committer, and credit the contributing agent with a
`Co-authored-by:` trailer only when the registry verifies its identity.

## Read first

| When you                                  | Read                                                                                         |
| ----------------------------------------- | -------------------------------------------------------------------------------------------- |
| Decide whether a commit credits the agent | [Credit AI co-authors: the rule](../../../docs/ai/attribution.md#the-rule)                   |
| Write the trailer and its display name    | [Credit AI co-authors: write the trailer](../../../docs/ai/attribution.md#write-the-trailer) |
| Read the registry or its statuses         | [Credit AI co-authors: the registry](../../../docs/ai/attribution.md#the-registry)           |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Resolve the current agent

Determine the agent product that performed the work, then look it up without network access:

```bash
node <skill-dir>/scripts/coauthor-registry.mjs lookup <agent>
```

- Exit `0`, `status: verified`: use the registered identity. Do not revalidate it.
- Exit `2`, `status: unavailable`: omit the co-author trailer. Do not search again.
- Exit `3`, `status: missing`: load and follow the `register-ai-agent` skill.
- Exit `1`: treat it as an operational error and omit the trailer.

The pushed registry is the durable memory. Do not create a private cache, Git config entry, expiry,
or periodic verification job for registered agents.

Append the exact model display name only when the runtime exposes it reliably; never guess or derive
a hidden model name.
