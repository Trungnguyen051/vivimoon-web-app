# The full suites run in CI, and pictures are compared only there

**Status:** accepted. Decided by the owner on 22 December 2026, after a day in which the picture job waited up to 57 minutes for one of GitHub's Macs.

Every story is a screenshot test (#269). The baselines were shot on the owner's Mac, so the suite ran there before every push (about 4 minutes, one session at a time under a machine-wide lock) and again on a `macos-26` runner (8 to 12 minutes once a Mac was free). The full unit suite ran twice the same way. Parallel build sessions queued behind each other on the owner's machine.

We considered:
- Markup snapshots in place of pictures. They are blind to a shared colour, spacing or font change.
- A hosted service. Chromatic is $179 a month at this repo's pace and its open-source plan does not fit; Argos is $100.
- Figma frames as the baselines. Figma and Chrome draw text differently, so the comparison would need a tolerance that hides a 2px slip, and most states have no frame. Matching the design stays the owner's by-eye step.
- Keeping the Mac baselines and comparing them on a Mac after merge only. The suite would still run on the owner's machine.

We chose:
- **CI is the full gate.** Typecheck and lint, the unit suite in 3 batches and the stories in 4 batches run side by side on Linux runners; `checks` sums them up and is the one check `master` requires. A session runs only what its change touches ([docs/agents/checks.md](../agents/checks.md)).
- **Pictures are drawn and compared only in CI**, in the Playwright image that matches `package-lock.json`, with Chromium's font hinting off. Outside CI a story runs without a picture.
- **A changed look is accepted from CI's own pictures** (`scripts/accept-pictures.sh`), never redrawn elsewhere.
- **A PR that changes a baseline waits for the owner; any other PR merges itself** once `checks` passes.

What the trial showed (22 December 2026, evidence in `~/vivimoon-build-evidence/ci-screenshots/`):
- Two different runners drew all 617 stories to the pixel, twice.
- Four batches finish in about 3 minutes; the Mac took 4 minutes locally.
- With default Linux text, 19 stories were a line taller than the Mac baselines. With hinting off, none were.

What follows:
- The Linux pictures differ from the Mac ones the owner approved by about 0.7% of pixels (text edges). Three stories differ more; the owner looked at those.
- The glyphs our fonts lack (`₫`, `→`, `•`, `–`) are drawn by the image's system fonts, not the Mac's. The image tag is pinned for that reason.
- Storybook on a Mac no longer matches a baseline to the pixel. Nothing compares the two.
- Two PRs that clash are found by the run on `master` after the second merges, not before.
