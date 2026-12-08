# Maintaining the shared skills

Keep the authoritative skill sources in stack. Publish changes on a feature branch with a PR;
preserve workspace discovery links and keep personal installations outside this workflow.

## Human docs hold the knowledge, skills navigate

Every practice, convention, design choice and the reason behind it lives in human documentation. A
skill holds only two things:

- **What applies to an agent alone**: when to load which skill, the agent's stage gates, how it works
  with the developer, its tool and session mechanics, and the way it runs a check that a person runs
  differently.
- **Navigation**: for each task the skill covers, the human page and section to read. Name the
  section, not only the page, so the agent loads what the task needs and nothing more. An agent
  following a skill reads both: the skill for its process, the page for the content.

The [documentation layout](../../docs/practices/documentation.md#where-each-document-lives) says
which repository and page owns a fact: shared practices in the stack's developer guide, UI and UX
rules in uikit, a repository's own role and practices in its `CONTRIBUTING.md`, and only install,
configuration and usage in a `README.md`.

Apply it on every change to a skill or a doc:

1. A new or changed practice goes to its human page first, in the repository that owns it. Update the
   skill's pointer in the same work. Never record a practice only in a skill.
2. Before adding text to a skill, ask whether a person doing the task by hand needs it. If yes, it
   belongs on a human page and the skill gets a pointer.
3. When a skill and a page disagree, check the code: correct whichever is wrong, then keep one text,
   on the page. Never merge the two into a third version.
4. A pointer into a repository outside the stack uses its workspace path, such as
   `kit/uikit/CONTRIBUTING.md#contrast`: agents read the local checkout `a-novel core sync` keeps fresh.
   A pointer into the stack is a relative link, so the docs build and link checks see it.
5. Touching a skill that still restates a human page, replace the restated text with a pointer in the
   same change.

## Choose the smallest useful instruction change

1. Identify the observed failure or repeated loading cost. Check the existing owner before adding
   another instruction, skill, reference, or script.
2. Preserve established product, architecture, security, dependency, testing, and publication
   decisions. Reorganization changes where a rule is read, not what it permits.
3. Prefer one authoritative rule with links from related skills. Merge only when tasks share the
   same trigger and workflow; split when a distinct task can load a materially smaller relevant
   reference. File count and word count are signals, not goals.
4. Make directions operational: state what to inspect or do, the qualifying condition, and when
   to stop. A decision ladder must preserve the same required behavior at every step.
5. Keep skill names stable unless a rename is needed. Put the task and trigger first in a concise
   description, and retain explicit boundaries. Check companion guidance and UI metadata after edits.

## Route detailed material

Keep mandatory cross-cutting constraints and the loading decision in `SKILL.md`. Material only an
agent needs, such as a tool procedure or a session contract, moves to `references/` when only a
subset of invocations needs it. A catalog, a template or a procedure a person also needs goes to a
human page instead, as rule 2 above says, and the skill links it. State exactly when each reference
must be read before action.
Link every reference directly from its owning entry point; avoid chains of routing documents.
References over 100 lines need a contents list that names their useful sections.

A selected reference's rules remain mandatory. Instructions already available in context need not
be reread. Resume from the current task and stage; do not restart the entire workflow after loading
a companion skill. Preserve consent and decisions already given.

## Verify the result

- Check frontmatter, skill names, descriptions, and relevant `agents/openai.yaml` metadata.
- Check local links, moved section anchors, and inbound links across the skillset. Keep code samples
  and template links distinct from links to skill resources.
- Account for moved instructions and review every deletion for lost policy, exceptions, or failure
  handling. Preserve examples verbatim unless their content itself needs correction.
- Walk representative prompts through the entry points and the references they select. Use
  [the simplicity and routing scenarios](prefer-small-solutions/references/evaluation.md) when
  changing shared guidance. Record a structural walkthrough separately from actual agent trials.
- Run the applicable repository formatting and lint checks. Report any unavailable checks.
- Describe meaningful behavior changes, loading changes, and validation in the PR. Do not claim
  model-quality, latency, or token savings from document size alone.

When adapting third-party text, retain source revision and licensing notices near the adapted
material. Upstream suggestions remain subordinate to the workspace's established decisions.
