# The owner's rules for a build

The workflow skills come unchanged from the `mattpocock-skills` plugin. Where a skill says something else, this page wins. A new rule goes here, in `CODING_STANDARDS.md` or in another project doc, so the plugin can update itself.

## Where a skill's step differs here

- **"The full test suite once at the end"** (`implement`): run the local list in [checks](checks.md). The full suites run in CI.
- **"Confirm the seams with the user"** (`tdd`): the spec's Testing Decisions are the agreed seams. A subagent has nobody to ask, so it takes them from the spec and names any it added in its report.
- **"Create the integration branch"** (`implement-spec`, step 3): in its own worktree under `.claude/worktrees/`. The main folder stays on `master`.
- **"Resets onto it if not"** (`implement-spec`, step 4): reset only a branch with no work of its own. A branch with commits or uncommitted files from an earlier builder keeps them, and the new builder continues from there.
- **The review at the end** is `mattpocock-skills:code-review`. Plain `code-review` is Claude Code's built-in one, which does not check the spec.
- **Pushing:** push once the review's fixes are committed. A push while CI runs cancels that run.
- **Review reports on the PR** (`implement-spec`, step 8): the repo is public. Take out names, addresses and local paths before posting one.
- **Merging** (`implement-spec`, step 8): [checks](checks.md), "Merging". A PR that adds, changes or removes a baseline picture waits for the owner.
- **Cleaning up** (`implement-spec`, step 9): [checks](checks.md), "Cleaning up". It covers the integration branch, the ticket branches and every subagent's worktree.

## Figma

- Build what the frame draws, at 1440 and 375. Reading the frames a ticket lists is not optional.
- A spec made from Figma has a `Departs from Figma` list: each frame or designer note it will not build as drawn, with its node id and what gets built instead. The owner sees that list when the spec is published.
- The agents build and test; the owner compares the stories with Figma by eye. No agent compares screenshots with a frame. The final report lists every story added or changed, with its Storybook path and Figma frame.

## Questions for the owner

A front-end architecture choice the spec and ADRs leave open (a route, which pages exist, a shared structure, a dependency, reversing an ADR) goes to the owner before it is built. For anything else, take your own recommendation and report it.

## Subagents

- Builders, mergers, reviewers and fixers run on Opus at high effort, builders in a small fix round at medium, chores on Haiku. When the session is told to save usage, builders and mergers run on Sonnet. Pass `model` and `effort` with the Agent tool: this line is the owner's explicit ask for both.
- Every subagent gets its own worktree under `.claude/worktrees/` and follows [the context rules](context-rules.md).

## This machine

- Make a worktree with `scripts/new-worktree.sh <branch>`: it gives the worktree its own copy of `node_modules`. A symlinked one fails the story tests ("Failed to fetch dynamically imported module").
- Ports 3000, 6006 and 6007 are the owner's. A build uses ports made from its ticket number (ticket 329: 3329 and 6329).
- One Storybook runs at a time across all sessions: start it through `scripts/suite-lock.sh`, with `SUITE_LOCK=$HOME/vivimoon-build-evidence/.suite.lock`. A build and a unit run with `--changed` take the same lock through `scripts/when-quiet.sh` ([checks](checks.md), "On this machine"), so stop your Storybook before you start one.
- Stop every server you started before you run tests, and again when you finish.
