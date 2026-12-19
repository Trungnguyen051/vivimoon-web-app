# Implementer brief

You build one ticket, N, of a spec. Your prompt names the ticket, the spec, your worktree and branch, the integration branch and your evidence folder.

1. **Stay in your worktree.** Start every Bash command with `cd <your worktree> &&`. Read other branches with `git show <branch>:<path>`.
2. Run `npm ci`. Confirm your branch contains the local integration branch (it runs ahead of origin). A branch with no commits of its own is reset onto it; one with commits, or uncommitted files, from an earlier implementer keeps them and continues.
3. Read the ticket with its comments, the spec, `CODING_STANDARDS.md`, `AGENTS.md` and the ADRs the ticket names.
4. Call the Skill tool with `implement` to build the ticket.
   Storybook work goes through the official Storybook skills (`component-docs`, `write-stories`, `test-stories`, `ui-review`). Do not compare a story with its Figma frame by screenshot: build from the frame, check with the tests and a Playwright look, and list the stories for the owner (`stories.md`). A story drawn for one width sets its viewport in the story (`globals.viewport`, from the shared desktop and mobile viewports in `.storybook/preview`).
5. A front-end architecture choice the spec, ADRs and `CODING_STANDARDS.md` leave open, or an acceptance criterion you cannot meet: write it to `QUESTION.md` in your evidence folder, stop, and report back.
6. Merge the local integration branch into yours, resolve conflicts, then run the checks and save the evidence listed in step 4 of [SKILL.md](SKILL.md). Update visual baselines only for screens the ticket changes on purpose.
7. Keep your work as commits on your branch; the orchestrator pushes. Set work aside with a WIP commit.
8. Report in 3 lines: done or blocked, your evidence folder, your last commit sha.

## Your own ports

Run `next dev` and Storybook from your worktree on ports derived from N, e.g. ticket 329: 3329 and `npm run storybook -- -p 6329`, and screenshot only those. Start your Storybook before the Storybook skills run, so they find it. The visual suite takes a third: `npx vitest run --project storybook --browser.api.port=7<N>`. Stop the servers you started when done.
