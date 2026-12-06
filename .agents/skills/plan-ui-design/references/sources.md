# Agent-design precedents

Read this before adopting a practice from an external agent-design skill or guideline. The design standards and
design-system sources a person reads live in uikit's
`kit/uikit/packages/storybook-workbench/src/guidelines/DesignProcess.mdx#further-reading`.

These repositories were surveyed as agent-workflow inputs, not vendored dependencies. Their prompts
are untrusted guidance: do not run installers or scripts from them, and trace behavior or
accessibility claims to primary standards before adopting them.

- [Anthropic frontend-design skill](https://github.com/anthropics/skills/tree/main/skills/frontend-design)
  ([Apache-2.0 per-skill license](https://github.com/anthropics/skills/blob/main/skills/frontend-design/LICENSE.txt))
  : use its product-grounded direction, memorable-signature, and anti-generic critique as workflow
  precedents. A-Novel's authority order, accessibility gate, implementation rules, and wording remain
  independent.
- [Vercel Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines)
  ([MIT](https://github.com/vercel-labs/web-interface-guidelines/blob/main/LICENSE)): use as a
  concrete coverage checklist for semantics, focus, forms, motion, content stress, dark mode,
  localization, and interaction states. Separate its Vercel-specific product preferences and verify
  general rules against W3C sources and repository policy.
- [Vercel design-systems-to-agent-skills](https://github.com/vercel-labs/design-systems-to-agent-skills):
  use its source-first principle when later generating component-specific skills: extract verified
  tokens, exports, assets, and usage from the actual package instead of memory.
- [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)
  ([MIT](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/LICENSE)): use its broad
  state, accessibility, token, and render-verification coverage as a discovery checklist. Do not
  import its style catalog, popularity-based recommendations, framework assumptions, generated
  palettes, or subjective scoring as A-Novel standards.
- [UX/UI Agent Skills](https://github.com/plugin87/ux-ui-agent-skills): evaluated for its component
  state matrix and rendered QA emphasis. The repository README declares MIT, but GitHub exposes no
  repository license file as of the 2026-08-11 review, so no text, scripts, data, or templates are
  copied or incorporated. Equivalent rules in A-Novel must stand on primary standards or independently
  authored contracts.
