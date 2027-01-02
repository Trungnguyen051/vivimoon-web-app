# Checks, merging and cleaning up (every session that pushes)

CI is the full gate. This machine runs little, so it stays free for builds. Decided by the owner on 22 December 2026 ([ADR 0043](../adr/0043-the-full-suites-run-in-ci-and-pictures-are-compared-only-there.md)).

## On this machine

Several sessions build here. Read `uptime` first: when the load is above the number of cores (`sysctl -n hw.ncpu`), run the checks one after another. Below that, typecheck, lint and knip may run together; vitest starts after them. Start a build with `scripts/when-quiet.sh npm run build`: it waits until no vitest or other Next build runs, the load is below the number of cores and the suite lock is free (a running Storybook holds it). Start no vitest while a build runs either (a load of 47 took three good tests over their 20 s limit). After 5 minutes it exits 1 and prints "gave up" with the reason; you decide then.

Run only:

- `npm run typecheck` and `npm run lint`;
- `npm run knip` (5 seconds): it fails on a file, export, type or dependency nothing uses. Search for the name, then delete it; if knip cannot see the use, or an ADR or open issue plans one, exempt that one name with the reason, in `knip.jsonc` or as `@public` on the export;
- the unit tests your change touches: `scripts/when-quiet.sh npm test -- --changed origin/master` (name your integration branch instead when you have one); the guard hook refuses it without the script. Count first: `npx vitest list --project unit --filesOnly --changed origin/master | wc -l`. Above 50 (a word list, a shared schema), run the test files beside your changes, `npx vitest run --project unit <test files>`, and leave the rest to CI. Start every vitest run of more than a few files through `scripts/when-quiet.sh`, except the guards of the next line;
- the repo-wide guards: `npx vitest run --project unit tests`. They read the whole source (a banned word, a missing title), so `--changed` cannot tell that your change touches them. Under half a minute. `scripts/push.sh`, which takes what `git push` takes, runs them before every push, and the guard hook refuses a plain `git push`; a `throwaway/` branch goes up without them;
- the story files you wrote or changed, and those beside each component you changed: `npx vitest run --project storybook <story files>`. It takes seconds and checks the play function, accessibility and layout. It compares no picture and writes none.

A test that times out (20 s) while other builds run is re-run alone, by its file, before it counts as red.

Never run the full `npm test`, `npm run test:visual` or `npm run test:full` here, nor `npx storybook tools test run` without story files (it runs every story). They are CI's. The guard hook (`.claude/hooks/guard-bash.mjs`) blocks the npm and vitest forms, and a local `--update` of stories.

## In CI (`.github/workflows/ci.yml`)

- It runs on every PR and on `master` after each merge. `scripts/ci-run.sh <branch>`, in the background (a subagent: in the foreground, Bash `timeout` 600000), waits for a pushed branch's run and prints `HEAD <sha>`, the run's link and its result (about 3 minutes). On a red run it also names the failed jobs, each test that failed for more than its picture, and the pictures when ten or fewer failed, and says when the only cause is new or changed pictures; on a cancelled run it says whether a newer push replaced it, and names no jobs. Exit 2 is no verdict (the run is not over, or never showed up): do what its message says, and look for no fault. With an open PR it waits for the PR's own run; with none (a ticket branch) it asks for one.
- Jobs, side by side: `static` (typecheck, lint, knip), `unit` in 3 batches, `pages`, `interrupted`, `pictures` in 4 batches, and `checks`, which passes only when the others did. `checks` is the one check `master` requires.
- A PR that changes only documents (`docs/`, `*.md`) skips `unit`, `pages`, `interrupted` and `pictures`. `.claude/` is code.
- `pages` builds the app and requests every page from a real server, signed out and as a member (`scripts/smoke-pages.mjs`): a Server Component that fails there passes every story. A new dynamic route needs a sample address in `scripts/site-pages.mjs`. Then it taps a link in Chromium and WebKit (`scripts/tap-pages.mjs`): the outline, then the page, never an empty one, what `Arrive` marks rising in the first view and its pictures fading in, and Back to the same place. It also changes the Listing (page number, filter, sort, picture view), Search, Orders, Vouchers and Knowledge in place: the list dims, then the new cards alone rise; more rows dim nothing. A route that gets a `loading.tsx` adds its move there, and its unknown address to `scripts/smoke-pages.mjs`.
- `interrupted` builds the app as well and interrupts a shopper step by step, in Chromium and WebKit (`scripts/interrupted-pages.mjs`): a reload, a second tab, another member, an answer that comes late, a second tap. It looks at where things end up. A page that copies state from a server read, storage or the address gets a step there when an interruption could leave it wrong. A new step holds answers back on purpose, never waits a fixed time, and is seen failing on the code before its fix, and the commit says so. A script that clicks through `element.click()` first checks `element.isConnected`; to measure what a shopper meets, it sends real touches (`page.touchscreen.tap`). A script that counts what a shopper meets first shows one run that must succeed and one that must fail, and prints both; only then does it count.
- `ONLY='#623' node scripts/interrupted-pages.mjs` runs only the steps with that in their name, on a built app; `scripts/tap-pages.mjs` takes it too, with the name of a move (`ONLY='Listing to page 2'`). One that matches nothing fails. CI never sets it.
- `sweep.yml` is started by hand (`gh workflow run sweep.yml --ref <branch>`) and gates nothing: every page in three browsers at three widths (`scripts/sweep-pages.mjs`), its findings in the run's summary. Red means it found something. It runs there, not here: 12 minutes in CI with no false finding, while here it overloads the Mac and gives timeouts that look like faults. It does not see what a carousel or another clipped box cuts off; that stays with the eye. A PR that changes what a shopper must do before a button works (the buy box, sign-in, checkout) starts it on its branch and merges after it is green: its script walks those flows, and no gate says it broke. (#646)
- **A PR that changes a CI check's script merges after its repeat run is green: the whole check, all its moves. One green run is no proof.** A fault of one in four often stays away once. `gh workflow run tap-repeat.yml --ref <branch>`, on the pushed branch before its PR merges, repeats all of `scripts/tap-pages.mjs` for 15 minutes on 8 machines (about 20 minutes, 30 rounds or more in WebKit) and gates nothing; with `-f check=interrupted-pages` it repeats `scripts/interrupted-pages.mjs`. A change to `scripts/site-pages.mjs`, which both use, needs both. The run's summary gives each machine's rounds and faults. Start it twice when the fault you mend came in fewer than one round in ten: 30 rounds miss that one too often. For a fault rarer than 1 in 100 rounds the proof is a step that forces it, red before the fix; the repeat run then only shows that the change broke nothing else. The other checks' scripts (`smoke-pages.mjs`, `sweep-pages.mjs`) have no such workflow: repeat one the same way in CI, on a throwaway branch, not on this machine.
- A fault in the repeat run is never waved through as a known one. A wait or tap that failed says which one it was, where the page stood and what it had asked for. Fix the cause when it lies in the check, report it when it lies in the shop, and repeat the run. Only a rare one that `master` shows as well, and that is reported with its count, may stay: say so in the PR.
- Read a red run with `gh run view <id> --log-failed`, narrowed with grep; never the whole log.

## Pictures

- A baseline is `__screenshots__/<story file>/<story>-chromium-linux.png`, drawn by CI's Linux runners and by nothing else.
- When `pictures` fails on a play function, an accessibility rule or a layout check, fix the code. One layout check has no picture: each phone story is also laid out at 320px, where nothing may run out of a pop-up or a card and the page may not move sideways (`.storybook/vitest.setup.ts`).
- When it fails because a story looks different, or is new: `scripts/accept-pictures.sh <run id>` puts the pictures CI drew in place. Then `node scripts/picture-sheets.mjs` draws every changed one on sheets, before on the left and after on the right, cut to what changed: look at every sheet, and open the picture itself where its label says it was drawn small. Commit the pictures you meant to change and push; one you did not mean to change is a bug in your change.
- **A picture that changed with no reason in your diff is repeated before it is accepted or its job re-run:** `gh workflow run tap-repeat.yml --ref <branch> -f check=pictures -f stories="<story files>"`. Green: one drawing, so your change moved it. Red: it is drawn in more than one way (the run's `drawings-*` hold each); mend the story, and repeat the commit you will merge, not a variant of it. Name every story file that shows the same part.
- Delete the baseline of a story you delete or rename: nothing removes it for you.
- A new Playwright version moves the image tag in `ci.yml`, `sweep.yml` and `tap-repeat.yml` with it, in one PR, with the baselines it redraws.
- A new Next version: run the `#623` steps without `LinkCatcher` (the note in its file), and measure #656 again (`scripts/measure-656.mjs`).

## Merging

Does the PR add, change or remove a baseline? `git diff --name-only origin/master...HEAD -- '*__screenshots__*'`

- **It does:** the PR waits for the owner. Tell them which stories changed and where the sheets are; they compare them in Storybook with the Figma frames. Once they approve, run `gh pr merge <n> --auto --squash` at once, without asking again. If a check then fails, tell them.
- **It does not:** run `gh pr merge <n> --auto --squash` once the PR is open and ready (not a draft); with a CI check's script in it, only once its repeat run is green ("In CI"), because `checks` does not wait for that run. It merges when `checks` passes.
- **It did not, and now it will:** before you push a commit that adds, changes or removes a baseline to a PR already set to merge itself, turn that off: `gh pr merge <n> --disable-auto`. `scripts/accept-pictures.sh` does it for you; a baseline you delete by hand does not. A new story has no baseline until CI has drawn one, so a PR with a new or changed story always ends up here.

Never merge past a red check (`--admin`), and never switch a required check off to get a PR in. `master` does not require a branch to be up to date: the run on `master` after a merge is the alarm for two PRs that clash, and a red `master` is fixed before anything else merges. When a PR merged after your last run and changed a file yours changes, or a text your pictures draw, run `gh pr update-branch <n>` and let that run decide.

A run on `master` cancelled by a later merge gives no verdict: wait for the newest run whose commit contains yours (`git merge-base --is-ancestor <yours> <its sha>`).

## Cleaning up

The work is done when its last PR is merged, the run on `master` is green and no follow-up (a retro, a feedback round) still needs the folder. Then clean up at once, without asking: this section is the owner's standing yes. It covers only what this work made.

1. Stop the servers and background tasks you started.
2. For each branch, check that nothing is lost: `git status --short` in its worktree is empty, and `git rev-parse <branch>` equals the `headRefOid` of its merged PR (`gh pr view <n> --json state,headRefOid`). A ticket branch has no PR: its last commit is in the integration branch (`git merge-base --is-ancestor`).
3. From the main folder: remove the worktree (`git worktree remove <path>`), then the local branch (`git branch -D <branch>`: a squash merge leaves it looking unmerged, which is why step 2 comes first). GitHub deletes a merged PR's remote branch; delete a ticket branch's remote yourself.
4. Say in the final report what you removed and what you kept.

What fails step 2 stays, and so does a branch a spec links to (a prototype, research) and anything another session or the owner made: name it in the report and leave the choice to the owner.
