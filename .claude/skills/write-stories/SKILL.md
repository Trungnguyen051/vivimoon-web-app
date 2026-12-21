---
name: write-stories
description: The rules for writing Storybook stories in a project. They cover which states get a story, the imports, play functions, and mocks for network requests and modules.
# Local fork of the Storybook write-stories skill: the project note below is
# ours. Keep it on re-sync, and re-sync by hand if upstream changes.
# Local additions to keep on re-sync: the "Project note: where page data comes from" and "Project note: writing and baselining" sections.
---

Prerequisites:

1. Storybook must be installed in the project. Invoke the `/storybook-init` skill to set up Storybook, but only if the user explicitly invoked this skill and approves a Storybook installation.
2. Storybook must be 11.0 or later. An 11.0 prerelease (`11.0.0-alpha.x`, `-beta.x` or `-rc.x`) or a canary build (`0.0.0-pr-*`) also counts. Treat a request to set up or install Storybook as approval to perform any required Storybook upgrade. For other requests, invoke the `/storybook-upgrade` skill only after the user explicitly approves an upgrade.

Run every Storybook CLI command from the package where Storybook is installed (in a monorepo often a leaf package such as `packages/ui`).

Run `npx storybook skills write-stories` in a command of its own, without `head` or `tail`, before you write a component or a story, and read its output: the rules for the stories of this project, with its imports, `play` functions, and mocks.

## Project note: where page data comes from

A page that is a server component feeds its stories from `lib/api/resources/*/mock`. A page or pop-up that loads or prices in the browser with `fetch` (through `apiRequest`) is answered by Mock Service Worker, from the same mocks: the default handlers are in `.storybook/handlers.ts` and apply to every story ([ADR 0042](../../../docs/adr/0042-storybook-answers-the-browsers-requests-with-msw-from-the-house-mocks.md)). To mock a request in a story, override a handler with `msw.use(http.get(...))` in the story's `beforeEach`; to serve a new route, add its handler to `handlers.ts`. Do not replace `fetch`, and do not write response JSON in a story beyond the error a story forces.

## Project note: writing and baselining

- Set `title: 'Area/Name'` in every story file's meta, which is the opposite of upstream's "leave `title` out": `tests/story-titles.test.ts` fails without it.
- A story that shows a clock or countdown freezes `Date.now` in its `beforeEach`; otherwise its baseline differs by a few pixels from run to run.
- Tune the CSS before the first baseline. A spacing change after it invalidates the baseline: delete and regenerate that file's baselines in the same commit.
- A visual run on a single story file needs `-u <name>` once per new story, then a second run without it. The first run only "fails" because the baseline was just written.
