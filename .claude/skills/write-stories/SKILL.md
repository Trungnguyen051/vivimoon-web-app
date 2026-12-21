---
name: write-stories
description: The rules for writing Storybook stories in a project. They cover which states get a story, the imports, play functions, and mocks for network requests and modules.
# Local fork of the Storybook write-stories skill: the project note below is
# ours. Keep it on re-sync, and re-sync by hand if upstream changes.
# Local addition to keep on re-sync: the "Project note: where page data comes from" section.
---

Prerequisites:

1. Storybook must be installed in the project. Invoke the `/storybook-init` skill to set up Storybook, but only if the user explicitly invoked this skill and approves a Storybook installation.
2. Storybook must be 11.0 or later. An 11.0 prerelease (`11.0.0-alpha.x`, `-beta.x` or `-rc.x`) or a canary build (`0.0.0-pr-*`) also counts. Treat a request to set up or install Storybook as approval to perform any required Storybook upgrade. For other requests, invoke the `/storybook-upgrade` skill only after the user explicitly approves an upgrade.

Run every Storybook CLI command from the package where Storybook is installed (in a monorepo often a leaf package such as `packages/ui`).

Run `npx storybook skills write-stories` in a command of its own, without `head` or `tail`, before you write a component or a story, and read its output: the rules for the stories of this project, with its imports, `play` functions, and mocks.

## Project note: where page data comes from

A page that is a server component feeds its stories from `lib/api/resources/*/mock`. A page that prices or loads in the browser with `fetch` waits for the mocking tool chosen in #408 (link its ADR here when it lands); until then it gets page tests, not stories. Do not replace `fetch` or add a dependency for it here.
