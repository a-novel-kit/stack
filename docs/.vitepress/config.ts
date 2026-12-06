import { defineConfig } from "vitepress";
import { tabsMarkdownPlugin } from "vitepress-plugin-tabs";

export default defineConfig({
  title: "A-Novel developer guide",
  description: "Set up a machine for A-Novel development, then learn how the code is built and how the team works.",
  // Served as the a-novel-kit/stack project site on GitHub Pages.
  base: "/stack/",
  cleanUrls: true,
  // Release notes link the migration guides on GitHub, so the site leaves
  // them out.
  srcExclude: ["migrations/**"],
  markdown: {
    config: (md) => {
      md.use(tabsMarkdownPlugin);
    },
  },
  themeConfig: {
    nav: [
      { text: "Dependencies", link: "/dependencies/", activeMatch: "^/dependencies/" },
      { text: "a-novel CLI", link: "/cli/", activeMatch: "^/cli/$" },
      { text: "Working with AI", link: "/ai/", activeMatch: "^/ai/" },
      { text: "Architecture", link: "/architecture/", activeMatch: "^/architecture/" },
      { text: "How we work", link: "/process/", activeMatch: "^/process/" },
      { text: "Practices", link: "/practices/", activeMatch: "^/practices/" },
      { text: "Runbooks", link: "/cli/ui", activeMatch: "^/cli/.+" },
      { text: "Sysadmins", link: "/sysadmins/", activeMatch: "^/sysadmins/" },
    ],
    sidebar: [
      {
        text: "Dependencies",
        items: [
          { text: "Overview", link: "/dependencies/" },
          { text: "Fluxer", link: "/dependencies/fluxer" },
          { text: "Git", link: "/dependencies/git" },
          { text: "GitHub", link: "/dependencies/github" },
          { text: "Commit signing", link: "/dependencies/signing" },
          { text: "Go", link: "/dependencies/go" },
          { text: "Node.js and pnpm", link: "/dependencies/node" },
          { text: "Podman", link: "/dependencies/podman" },
        ],
      },
      {
        text: "a-novel CLI",
        items: [{ text: "Install and set up", link: "/cli/" }],
      },
      {
        text: "Working with AI",
        items: [
          { text: "Set up an agent", link: "/ai/setup" },
          { text: "Work with an agent", link: "/ai/" },
          { text: "Credit AI co-authors", link: "/ai/attribution" },
        ],
      },
      {
        text: "Architecture",
        items: [
          { text: "Repositories", link: "/architecture/" },
          { text: "Services", link: "/architecture/services" },
          { text: "Platforms", link: "/architecture/platforms" },
          { text: "Client and server", link: "/architecture/client-server-boundary" },
        ],
      },
      {
        text: "How we work",
        items: [
          { text: "From idea to release", link: "/process/" },
          { text: "The board", link: "/process/board" },
          { text: "Design a change", link: "/process/design" },
          { text: "Git", link: "/process/git" },
          { text: "Pull requests", link: "/process/pull-requests" },
          { text: "Reviews", link: "/process/reviews" },
          { text: "CI checks", link: "/process/ci" },
          { text: "Dependency updates", link: "/process/dependency-updates" },
          { text: "Versions", link: "/process/versions" },
          { text: "Releases", link: "/process/releases" },
          { text: "Roles and access", link: "/process/roles" },
        ],
      },
      {
        text: "Practices",
        items: [
          { text: "Overview", link: "/practices/" },
          { text: "Simplicity", link: "/practices/simplicity" },
          { text: "Choosing dependencies", link: "/practices/choosing-dependencies" },
          {
            text: "Go",
            collapsed: true,
            items: [
              { text: "Go", link: "/practices/go" },
              { text: "Services", link: "/practices/go-services" },
              { text: "Telemetry", link: "/practices/go-telemetry" },
              { text: "Request limits", link: "/practices/request-limits" },
              { text: "Tests", link: "/practices/go-testing" },
              { text: "Libraries", link: "/practices/go-libraries" },
            ],
          },
          {
            text: "Data and contracts",
            collapsed: true,
            items: [
              { text: "SQL", link: "/practices/sql" },
              { text: "Migrations", link: "/practices/migrations" },
              { text: "API contracts", link: "/practices/api-contracts" },
              { text: "REST APIs", link: "/practices/rest-api" },
              { text: "Protobuf", link: "/practices/proto" },
              { text: "JavaScript clients", link: "/practices/js-client" },
            ],
          },
          {
            text: "Frontend",
            collapsed: true,
            items: [
              { text: "Browser code", link: "/practices/frontend" },
              { text: "Svelte", link: "/practices/svelte" },
              { text: "Tests", link: "/practices/frontend-tests" },
            ],
          },
          {
            text: "Build and tooling",
            collapsed: true,
            items: [
              { text: "Containers", link: "/practices/containers" },
              { text: "Compose files", link: "/practices/compose" },
              { text: "Bash", link: "/practices/bash" },
              { text: "Workflows", link: "/practices/workflows" },
              { text: "Package scripts", link: "/practices/package-scripts" },
            ],
          },
          {
            text: "Writing",
            collapsed: true,
            items: [
              { text: "Prose", link: "/practices/writing" },
              { text: "Documentation", link: "/practices/documentation" },
              { text: "Code comments", link: "/practices/code-comments" },
            ],
          },
        ],
      },
      {
        text: "Runbooks",
        items: [
          { text: "Use the terminal UI", link: "/cli/ui" },
          { text: "Run services", link: "/cli/services" },
          { text: "Test and build", link: "/cli/test-build" },
          { text: "Manage secrets", link: "/cli/secrets" },
          { text: "Back up service data", link: "/cli/volumes" },
          { text: "Work in parallel stacks", link: "/cli/stacks" },
          { text: "Comment as the bot", link: "/cli/bot-comments" },
        ],
      },
      {
        text: "Sysadmins",
        items: [
          { text: "Requirements and duties", link: "/sysadmins/" },
          { text: "Google Cloud CLI", link: "/sysadmins/gcloud" },
          { text: "OpenTofu", link: "/sysadmins/opentofu" },
          { text: "Bitwarden", link: "/sysadmins/bitwarden" },
          { text: "Configure repositories", link: "/sysadmins/repositories" },
          { text: "Create a repository", link: "/sysadmins/create-repository" },
          { text: "Promote a branch", link: "/sysadmins/promote-branch" },
          { text: "Halt or roll back an Epic", link: "/sysadmins/epics" },
          { text: "Visual test references", link: "/sysadmins/visual-tests" },
          { text: "Audit-log alerts", link: "/sysadmins/audit-alerts" },
          { text: "Fluxer bots", link: "/sysadmins/fluxer-bots" },
          { text: "Add a member", link: "/sysadmins/add-member" },
          { text: "Promote a member", link: "/sysadmins/promote-member" },
          { text: "Offboard a member", link: "/sysadmins/offboard-member" },
          { text: "Respond to a compromise", link: "/sysadmins/respond-to-compromise" },
        ],
      },
    ],
    // List sub-sections too, so a reader can jump past a step already done.
    outline: [2, 3],
    search: { provider: "local" },
    editLink: {
      pattern: "https://github.com/a-novel-kit/stack/edit/master/docs/:path",
    },
    socialLinks: [
      { icon: "github", link: "https://github.com/a-novel-kit/stack" },
      { icon: "fluxer", link: "https://fluxer.gg/zrf7UIAg" },
    ],
  },
});
