# Implementer brief

You build one ticket, N, of a spec. Your prompt names the ticket, the spec, your worktree and branch, the integration branch and your evidence folder.

1. **Stay in your worktree.** Start every Bash command with `cd <your worktree> &&`. Read other branches with `git show <branch>:<path>`.
2. Run `npm ci`. Confirm your branch contains the local integration branch (it runs ahead of origin). A branch with no commits of its own is reset onto it; one with commits, or uncommitted files, from an earlier implementer keeps them and continues.
3. Read the ticket with its comments, the spec, `CODING_STANDARDS.md`, `AGENTS.md`, the ADRs the ticket names and the build's `notes/index.md` (in the shared evidence directory).
4. Call the Skill tool with `implement` to build the ticket. Run its `code-review` as `cd <your worktree>`, then target `<integration branch>...HEAD`, so it reviews your branch and not the main checkout (run from the main checkout the range is empty). If the range is empty, stop and fix the invocation; `code-review.md` never says the range was empty, and `check-evidence.sh` fails one that does.
   A criterion about layout, a breakpoint, overflow, focus or a computed style is proven by a saved Playwright measurement file in your evidence folder, linked from `criteria.md`; a class name, a jsdom test or a picture is not proof.
   A state whose look is a colour (a fill, a border, a text colour) gets a computed-style assertion in its story's `play` function, not only a baseline: a subtle colour passes a visual diff against the old baseline.
   Storybook work goes through the official Storybook skills (`component-docs`, `write-stories`, `test-stories`, `ui-review`). Do not compare a story with its Figma frame by screenshot: build from the frame, check with the tests and a Playwright look, and list the stories for the owner (`stories.md`). A difference from the Figma frame stands only if the spec, the ticket, an ADR or a designer-gap answer asks for it; quote that line in `decisions.md`. Otherwise build what the frame draws. A story drawn for one width sets its viewport in the story (`globals.viewport`, from the shared desktop and mobile viewports in `.storybook/preview`).
5. Changing anything the spec writes out (a function's arguments, a store's shape, a route, a file's place) is a front-end architecture choice, as is any choice the spec, ADRs and `CODING_STANDARDS.md` leave open. Write these, and any acceptance criterion you cannot meet, to `QUESTION.md` in your evidence folder, stop, and report back.
6. Merge the local integration branch into yours, resolve conflicts, read `notes/index.md` again so rules added mid-run apply, run the tests of the page or component you changed (a sibling ticket may have changed the same interaction and its test), then run the checks and save the evidence listed in step 4 of [SKILL.md](SKILL.md). Keep pictures in the evidence folder root (`check-evidence.sh` reads `*.png` there only), save every file `criteria.md` cites before citing it, and edit proof lines only, never a quoted criterion (regenerate from the ticket file if in doubt). A ticket with a phone frame saves a full-page PNG at 375 and at 360, not viewport-only. A test that times out is a slow test: name it in `slow-tests.md` in your evidence folder, and never fix it by a re-run alone. Update visual baselines only for screens the ticket changes on purpose.
7. Keep your work as commits on your branch; the orchestrator pushes. Set work aside with a WIP commit.
8. Before reporting, run `.claude/skills/implement-spec/check-evidence.sh <evidence-folder> <worktree> <ticket>` (with `BASE=<integration branch>`) and fix every FAIL it prints.
9. Report in 3 lines: done or blocked, your evidence folder, your last commit sha. Do not hand back (SubagentHandback) until fully done, and end with a plain-text final reply: a hand-back spent on "waiting on background work" is your one report, and the real one is refused. The orchestrator puts this line in every brief.

## Your own ports

Run `next dev` and Storybook from your worktree on ports derived from N, e.g. ticket 329: 3329 and `npm run storybook -- -p 6329`, and screenshot only those. Start your Storybook before the Storybook skills run, so they find it. The visual suite takes a third: `npm run test:visual -- --browser.api.port=7<N>`. Stop every server and Storybook you started before you run a suite, and again when done: a leftover process holding the lock stalled the visual suite for about 40 minutes.

Run the unit suite as `scripts/suite-lock.sh npm test -- --maxWorkers=50%`. Only one full `npm test`, visual suite or Storybook runs at a time across all agents. The lock is taken only when `SUITE_LOCK=$HOME/vivimoon-build-evidence/.suite.lock` is in front of that very command (a shell does not keep it between commands; leave `~` out, it is not expanded in a variable assignment): `SUITE_LOCK=... npm run test:visual`, `SUITE_LOCK=... npm run test:full`, `SUITE_LOCK=... scripts/suite-lock.sh npm test`. A Storybook for a Playwright look starts as `SUITE_LOCK=... scripts/suite-lock.sh npm run storybook -- -p 6<N>` as a background command and stops right after the look. Ports 3000, 6006 and 6007 are the owner's.

## Using less

Every step re-reads your whole history, so what enters it early is paid for on every later step.

- **Figma:** reading the frames the ticket lists is not optional; the evidence reviewer fails a listed frame that `decisions.md` does not show was read. Call `get_metadata` on a frame first, then `get_design_context` only on the child nodes you build. Never pull a whole-page frame into your own context; if you need one, send a Haiku helper to read it (a trivial chore) and hand back a short summary.
- **Batch shell work:** chain related commands in one Bash call (`npm run typecheck && npm run lint && ...`), not one command per step.
- **Report once:** after every background job you started has finished or been stopped. Stopping to wait counts as not reporting.
- **Never start an agent to wait:** a no-op helper costs a turn; the completion notification is the only way to wait.
- **Never wait in a loop:** no `sleep`, `until` or `--watch` polling. Run long jobs (the suites, the lock, Storybook, `gh pr checks`) with `run_in_background` and act on the notification.
