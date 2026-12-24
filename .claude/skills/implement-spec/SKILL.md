---
name: implement-spec
description: "Implement the result of /to-spec and /to-tickets in code. Use when asked to build a whole spec (all of its tickets) in this repo, on one integration branch with parallel implementer subagents; for a single ticket use /implement."
# Local fork of mattpocock-skills:implement-spec (plugin ships with
# disable-model-invocation: true, which hides it from auto-invocation).
# This copy omits that flag so it can trigger on its own in this repo
# (see CLAUDE.md). Re-sync manually if the upstream skill changes —
# check ~/.claude/plugins/cache/claude-plugins-official/mattpocock-skills/*/skills/engineering/implement-spec/SKILL.md.
# Local additions to keep on re-sync: step 3 (integration worktree, evidence
# repo), steps 4-5 (per-ticket code review, evidence folder with criteria.md,
# evidence reviewer gate before merge, merger commits the evidence) and the
# sibling IMPLEMENTER.md (with its "Using less" rules), check-evidence.sh (with its self-check), round-stories.sh,
# the merger report form and the Models and effort line, and the code-review target
# (branch range, run from the worktree) in step 7, one reviewer per area with a line per file and one by removal (step 7), when a line may be deleted and when a finding is fixed (step 7), the search before a report is posted (step 8), one push for two merges (step 5), the fast-forward merge the session runs itself (step 5), the fresh session for step 7, and the context-rules pointers (under Models
# and effort, and in step 7) with medium effort for small fix rounds.
---

You have been provided a spec. This spec should have tickets associated with it, describing how to implement the spec.

The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`.

The goal is the entire spec implemented on a single **integration branch**, with every ticket resolved the way the issue tracker closes work.

The tickets are not a list of steps. They are a **task graph** with blocking relationships between them. This means there is always a **frontier** of tickets which are ready to be grabbed.

Delegate all hands-on work, including debugging, to subagents (a fast-forward merge is the one exception, step 5), each started with a fresh context window.

Communication to and from subagents should be sparse. Communicate primarily through **context pointers**: to the spec, tickets, research notes, and previous commits. Don't duplicate information already available via pointers.

**Implementer subagents** should be run in the background where possible for maximum concurrency.

**Models and effort (owner, 21 Dec; Opus builders 23 Dec):** implementer and merger subagents run on Opus (on Sonnet when the session is told to save usage); the fixer runs on Opus; the code review runs on Opus; trivial chores run on Haiku. Ticket implementers, mergers, reviewers and fixers run at high effort. Builders in small fix rounds (owner feedback on already built work) run at medium (owner, 22 Dec). The Agent tool has an `effort` parameter, so pass that `effort` with the `model` wherever a subagent is started (the owner's instruction is the explicit ask that parameter requires).

**Context:** the orchestrator and every subagent follow [the context rules](../../../docs/agents/context-rules.md).

## Steps

1. Read the spec and tickets to understand the task graph.

2. (optional) Use an **exploration subagent** to conduct any exploration required by the tickets - relevant codebase files or external documentation. Ensure the exploration subagent can save files - it should save its markdown notes in a directory outside the repo, accessible by all future subagents. This lets **implementer subagents** focus on implementation rather than exploration.

3. Create the integration branch in its own worktree, `git -C <repo> worktree add -b <branch> <repo>/.claude/worktrees/integration-<spec>` (named for the spec, e.g. `integration-nav`: another build may already hold `integration`); every merge happens there. Make every worktree with `git -C <repo> worktree add`. Run `git init` in the shared evidence directory, so a lost folder comes back from git. That repo is shared with other builds' folders (some are their own repos): everyone, the orchestrator included, adds only their own folder (`git add <folder>`), never `-A` or `.`. The guard hook (`.claude/hooks/guard-bash.mjs`) also blocks `git reset`, `checkout`, `switch` and `restore` there, so a sweep cannot be undone by reset: commit it right the first time. No pre-commit hook belongs in that repo. If the issue tracker closes work through PRs, or the user asks for one, open a draft PR after the first merge in step 5 (a branch with no commits ahead of main can't open one), marked as closing the spec and tickets. Keep the progress comment on the spec as `progress.md` in the evidence directory and push it whole each time (`gh api -X PATCH repos/<owner>/<repo>/issues/comments/<id> -F body=@progress.md`), not edited in place. At build start, ask the owner once whether master may be merged into the integration branch at quiet points. The orchestrating session runs that merge itself, and a subagent pushes and runs the merger's checks (step 5). A subagent never starts a master merge.

4. Use a fresh **implementer subagent** for each ticket, each in its own worktree on its own branch, briefed with [IMPLEMENTER.md](IMPLEMENTER.md) plus the per-build facts (ticket number, spec, integration branch, evidence folder) and the Figma file key and node ids from the ticket, with the line "reading the frames is not optional". Each implementer subagent:
   - confirms its worktree is based on the integration branch before starting, and resets onto it if not;
   - calls the Skill tool with `implement` to build the ticket (TDD, commit, `code-review`, commit the fixes);
   - merges the integration branch tip into its own branch;
   - then runs only `npm run typecheck`, `npm run lint`, `npm test -- --changed <integration branch>`, the repo-wide guards (`npx vitest run --project unit tests`) and the story files it wrote or changed (`npx vitest run --project storybook <story files>`, no pictures compared), never the full suites on this machine ([checks](../../../docs/agents/checks.md)); pushes its branch, runs `scripts/ci-run.sh <its branch>` in the foreground (Bash `timeout` 600000) for the full suites, and saves **evidence** to a per-ticket folder in a shared directory outside the repo:
     - `typecheck.txt`, `lint.txt`, `test.txt` (the `--changed` run): each command's full output, under a first line `HEAD <sha>` from `git rev-parse HEAD` when it ran;
     - `ci.txt`: the output of `scripts/ci-run.sh` (`HEAD <sha>`, the run's link, `conclusion success`);
     - `code-review.md`: the code review's report;
     - `decisions.md`: choices the spec leaves open;
     - `criteria.md`: each acceptance criterion quoted word for word, beside the test, recording or measurement that proves it. Behaviour in a browser (CSS, motion, transitions) is proven by a measurement in a browser;
     - a PNG of each changed screen or story, at 1440 and 375 where both apply, and for a ticket that changes stories, `stories.md`: every story added or changed, its Storybook path, and the Figma frame (node id and link) the owner compares it with. Storybook work goes through the official Storybook skills (`component-docs`, `write-stories`, `test-stories`, `ui-review`);
   - runs `.claude/skills/implement-spec/check-evidence.sh <evidence-folder> <worktree> <ticket>` until it prints `evidence OK`;
   - reports done with a pointer to that folder, not a summary of it.

   An implementer stopped by a usage limit is resumed with SendMessage, not restarted. One stopped by a connection error is resumed the same way: test the connection in the same turn, and if it is still down, schedule a retry in 5 minutes before you end the turn. One that reports `blocked: handoff at <path>` is replaced by a fresh implementer on the same branch, briefed with that file.

   Record every new or changed rule in `notes/index.md` in the evidence directory, and still message the running agents whose work it changes. A sibling's merge is not such a change (step 6 of their brief takes in the latest tip), and a message can push a builder's running command into the background. A change from outside the build (a resumed or messaged agent, an owner decision) goes through the build session as a ticket-sized note in `notes/index.md`, never as a push to the integration branch, so reviews and evidence cover it. When the owner's decision conflicts with a spec or ticket line, edit that line on the issue. When the orchestrator's ruling does, the orchestrator edits it, or the PR body names the departure.

   When agent teams are enabled, spawn each implementer as a teammate so it gets its own pane.

5. Once an **implementer subagent** completes, an **evidence reviewer subagent** judges its evidence folder against the ticket's acceptance criteria and the spec. It first runs `check-evidence.sh` on the folder (with `BASE=<integration branch>`); any FAIL it prints is a fail. It edits no code and answers pass, or fail with the unmet criteria. A missing screenshot or missing test output for a criterion is a fail. On fail, send the criteria back to a fresh **implementer subagent** on the same branch. On pass, when the merge is a fast-forward of a commit whose `ci.txt` is green, run it yourself: merge, commit the ticket's evidence folder, run typecheck and lint, push; that commit needs no second CI run. When a ticket's merge and a `master` merge are both due, merge both, then push once (a second push cancels the first one's CI run) and run `scripts/ci-run.sh <integration branch>`: no `ci.txt` covers that new tip. If typecheck or lint fails, do not push: a fresh implementer fixes it. Any other merge goes to a **merger subagent**, which also commits the ticket's evidence folder in the evidence repo (`git add <that folder>` only, never `-A`), runs `npm run typecheck` and `npm run lint` on the integration branch, pushes it and runs `scripts/ci-run.sh <integration branch>` in the foreground (Bash `timeout` 600000) instead of any suite here. The merger reports in this form and no other:

   ```
   merge <sha>
   typecheck <exit code>
   lint <exit code>
   ci <conclusion> <run url>
   ```

   An evidence reviewer on Sonnet maps criteria to proof well but does not open the PNGs (the #436 reviewers said so): never report a visual review from it, and keep the owner's by-eye comparison of the stories in `stories.md`.

   The orchestrator trusts that line and opens a log only when a code is non-zero or `ci` is not `success`; `check-evidence.sh` is its single gate for an evidence folder, so it does not open the folder itself. For a round's report it runs `.claude/skills/implement-spec/round-stories.sh <build evidence folder> <round> <ticket>...`, which writes `stories-round<N>.md` and prints the part for the owner.

   When the same test appears in two tickets' `slow-tests.md`, open a fix for it then.

   Wait for an agent by its completion notification; never start an agent just to wait.

   Every brief names how a subagent reaches the orchestrator: the surface id, re-given at each round, and a fallback file the orchestrator watches (e.g. `notes/outbox-<ticket>.md` in the evidence directory) for when a message fails with "No workspace or surface matches that target". A failed message is also told to the user in the reply.

6. If this changes the **frontier** of available tickets, kick off more **implementer subagents** to work on the new tickets. This allows for maximum concurrency.

7. For a spec of 6 or more tickets, the session that ran steps 1-6 writes a handoff file, reports it and stops; a fresh session does this step onward. Once all tickets are complete, review the integration branch from the integration worktree, target `origin/master...<integration branch>` (the branch by name: `HEAD` is `master` when the skill starts in the main folder, and the range is empty), noise left out ([context rules](../../../docs/agents/context-rules.md)). Start one reviewer subagent per area, side by side; every review brief names the integration worktree and has each command start with `cd <worktree> &&`. Each calls the Skill tool with `code-review` on its area's production files, tests, stories and deleted tests. Each report ends with one line per file: read, read in part, or not read; a file no reviewer read is reviewed before the fixer starts. One more reviewer works by removal: in a scratch copy it takes out one production line at a time and runs the area's unit tests, and a line whose removal stays green is a finding. The finding is the missing test; it proposes deleting the line only when it names the state the line was meant for and why that state cannot occur. (#499, #547) Fix all issues raised by the code review in a single fresh **fixer subagent**, on Opus at `effort: high`. A finding is `fixed` when the measurement that found it passes; otherwise it is `fixed in part`, with the open case named.

8. If a draft PR exists, rewrite its body (keeping the closing references), comment the code review's reports on it (the repo is public: first search them for names, addresses and local paths, and take those out) and mark it ready for review. Merging follows [checks](../../../docs/agents/checks.md): a PR that adds, changes or removes a baseline picture waits for the owner's approval after their Storybook-against-Figma comparison, then turn auto-merge on (`gh pr merge --auto --squash`) without asking again; a PR that changes no picture gets it turned on once it is open and ready. Otherwise, resolve each ticket the way the issue tracker closes work, and report the integration branch.

9. Clean up all **implementer subagent** worktrees.

10. Once the PR is merged and its tickets are closed, remove what the build left behind: the integration worktree, the integration branch and every ticket or fix branch, locally and on the remote. Before deleting, check that the PR is merged and its head commit is the integration branch's tip; ticket and fix branches must be ancestors of that head. Delete with `git branch -D`: after a squash, `-d` refuses. A branch with unmerged work, or one a spec links to (a prototype or research branch), stays.

The agents build; the owner does the Figma comparison. No agent compares a story with its Figma frame by screenshot (it costs too much CPU and usage): checking is the tests plus a Playwright look at the story or page. The final report lists every story added or changed, with its Storybook path and Figma frame, so the owner knows which to compare by eye.
