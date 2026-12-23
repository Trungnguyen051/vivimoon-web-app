@AGENTS.md

## Agent skills

Every build, fix, plan and review session follows `docs/agents/context-rules.md` (keep context small).

Every session that pushes follows `docs/agents/checks.md`: what to run on this machine (little), what CI runs (everything), where baseline pictures come from, and when a PR merges itself.

### iPhone Safari

A fault seen only on an iPhone, or a change to what stands at the top of its screen: read `docs/agents/iphone-safari.md` first. No desktop browser and no story shows it.

### Issue tracker

Issues live as GitHub issues (`Trungnguyen051/vivimoon-web-app`), via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default canonical labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context — `GLOSSARY.md` + `docs/adr/` at repo root. See `docs/agents/domain.md`.

### Feature workflow

Default pipeline for any new feature, idea, or plan, in this order:

1. **`/grill-with-docs`** — interview to sharpen the idea before anything is built; writes ADRs/glossary entries as it goes. A question that needs a runnable answer (state logic, a UI you have to see) detours through `/mattpocock-skills:prototype`, and the answer comes back into the grilling. Work that fits one session goes from here straight to step 4.
2. **`/to-spec`** — synthesize the discussion into a spec (Problem/Solution/User Stories/Implementation Decisions/Testing Decisions), published as a GitHub issue labeled `ready-for-agent`.
3. **`/to-tickets`** — break the spec into tracer-bullet tickets (vertical slices, each with its blocking edges), published as GitHub issues in dependency order — see the M4 issues (#12/#14/#15/#16) for the shape.
4. **`/implement`** — implement one ticket: TDD at the agreed seams, typecheck + tests regularly, then it commits, runs `/code-review` itself, and commits any fixes on top. Re-run `/code-review` standalone for a second pass if wanted.
5. **`/retro`** — in the session that did the build, before it is cleared: a mechanical mistake becomes a check, a judgement call becomes a rule in `CODING_STANDARDS.md`.

Steps 1–3 share one context window, so the spec and tickets build on the grilling. Each ticket's `/implement` starts in a fresh one.

A bug starts at **`/mattpocock-skills:diagnosing-bugs`** instead (a red feedback loop first, then the fix with a regression test), and ends with `/retro` in the same session.

`CODING_STANDARDS.md` at the repo root holds the rules `/code-review` enforces.

Work already spec'd and ticketed (an open `ready-for-agent` issue) starts at step 4. Trivial fixes and small continuations of in-flight work don't need the full pipeline — use judgment.

The first four are forked locally under `.claude/skills/` (each `SKILL.md` notes it's a fork) because the upstream `mattpocock-skills` plugin versions ship with `disable-model-invocation: true`, which hides them from auto-invocation entirely — the local copies drop that flag so this pipeline can trigger on its own instead of requiring an explicit `/name` every time. The plugin originals remain reachable at `/mattpocock-skills:<name>` and are the source of truth — if `grill-with-docs`, `to-spec`, `to-tickets`, or `implement` change upstream, re-sync the local copy by hand.

Four more are forked the same way: **`/retro`** (step 5), and outside the default pipeline **`/implement-spec`** (build a whole spec's tickets on one integration branch — the many-ticket alternative to step 4), **`/wayfinder`** (plan work too big for one session as a map of decision tickets), and **`/triage`** (move issues through the triage labels).
