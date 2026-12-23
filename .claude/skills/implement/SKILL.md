---
name: implement
description: Implement a piece of work based on a spec or set of tickets. Use whenever asked to implement, build, or work on a ticket/issue in this repo — runs TDD at the agreed seams, commits, then runs /code-review and commits any fixes.
# Local fork of mattpocock-skills:implement (plugin ships with
# disable-model-invocation: true, which hides it from auto-invocation).
# This copy omits that flag so it's part of this repo's default feature
# workflow (see CLAUDE.md). Re-sync manually if the upstream skill changes —
# check ~/.claude/plugins/cache/claude-plugins-official/mattpocock-skills/*/skills/engineering/implement/SKILL.md.
# Local additions to keep on re-sync: the paragraph on Spec and Standards
# findings after the code-review step, the push after the review, and the context-rules paragraph.
---

Implement the work described by the user in the spec or tickets.

If the user passes a ticket reference, fetch it (and its spec, if any) from the issue tracker and state its title before starting. If the reference is ambiguous, ask.

Call the Skill tool with "tdd" where possible, at pre-agreed seams.

Follow [the context rules](../../../docs/agents/context-rules.md) throughout, and pass them to the reviewers: a big diff is reviewed by area, noise left out.

Run typechecking regularly, single test files regularly, and the tests your change touches once at the end (`npm test -- --changed origin/master`, then the repo-wide guards, `npx vitest run --project unit tests`). The full suites run in CI, not on this machine: [checks and merging](../../../docs/agents/checks.md).

Once done, commit your work to the current branch.

Then call the Skill tool with "code-review" to review the work. Commit any fixes on top.

A Spec finding that an acceptance criterion is unmet is fixed, or raised as a question to the user. A Standards finding is fixed within the ticket's scope; a fix reaching beyond it becomes a follow-up note.

Push once the review's fixes are committed: a push while CI runs cancels that run, so work pushed before its review pays for a run nobody reads.
