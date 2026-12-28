@AGENTS.md

## Agent skills

Every build, fix, plan and review session follows `docs/agents/context-rules.md` (keep context small).

Every session that pushes follows `docs/agents/checks.md`: what to run on this machine (little), what CI runs (everything), where baseline pictures come from, when a PR merges itself, and what to clean up once it has. Its story commands replace step 3 of the Storybook section in `AGENTS.md`, which can run every story.

### iPhone Safari

A fault seen only on an iPhone, or a change to what stands at the top of its screen: read `docs/agents/iphone-safari.md` first. No desktop browser and no story shows it.

### Issue tracker

Issues live as GitHub issues (`Trungnguyen051/vivimoon-web-app`), via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default canonical labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context — `GLOSSARY.md` + `docs/adr/` at repo root. See `docs/agents/domain.md`.

### Knowledge graph

`graphify query` gives a first pointer here; check its answer in the code, because `graphify-out/` is rebuilt only now and then.

- **Ask with 2 to 4 code words, not a sentence:** `graphify query "saved orders" --budget 1000`, not "how do we stop two orders mixing". On 14 known questions, code words found the right file every time and sentences 9 times.
- **Then narrow:** `graphify explain "<name>"` for what uses one component or function, `graphify affected "<name>"` for what a change can reach.
- **Tests, stories and old plans are not in it** (`.graphifyignore`): look beside the file, or grep.

Skip the `graphify update` step of the home `CLAUDE.md`: the guard hook blocks it in the main folder, and in a worktree it rewrites tracked files that do not belong in your PR. To refresh the graph, when the owner asks: in a worktree of its own, delete `graph.json` and `manifest.json` from `graphify-out/`, run `graphify update .`, and open a PR with only that. Starting without the old graph is what leaves no leftovers.

### Feature workflow

The skills below come unchanged from the `mattpocock-skills` plugin, which updates itself. Every session that uses one also follows `docs/agents/build-rules.md`: the owner's own rules, which win where a skill says something else.

They start only from a typed command: the owner types it, or the orchestrator sends it to a session. When the work needs one that was not started, name the command and ask for it.

Default pipeline for any new feature, idea, or plan, in this order:

1. **`/mattpocock-skills:grill-with-docs`**: an interview that sharpens the idea before anything is built and writes ADRs and glossary entries as it goes. A question that needs a runnable answer (state logic, a UI you have to see) detours through `/mattpocock-skills:prototype`, and the answer comes back into the grilling. Work that fits one session goes from here straight to step 4.
2. **`/mattpocock-skills:to-spec`**: the discussion becomes a spec, published as a GitHub issue labeled `ready-for-agent`.
3. **`/mattpocock-skills:to-tickets`**: the spec becomes tracer-bullet tickets with their blocking edges, published as GitHub issues in dependency order.
4. **`/mattpocock-skills:implement`**: one ticket, test first, reviewed with `mattpocock-skills:code-review`, committed. For all tickets of a spec on one integration branch: `/mattpocock-skills:implement-spec`.
5. **`/mattpocock-skills:retro`**: in the session that did the build, before it is cleared: a mechanical mistake becomes a check, a judgement call becomes a rule in `CODING_STANDARDS.md`.

Steps 1–3 share one context window, so the spec and tickets build on the grilling. Each ticket's step 4 starts in a fresh one.

A bug starts at **`/mattpocock-skills:diagnosing-bugs`** instead (a red feedback loop first, then the fix with a regression test), and ends with step 5 in the same session.

Outside the pipeline: **`/mattpocock-skills:wayfinder`** plans work too big for one session as a map of decision tickets, and **`/mattpocock-skills:triage`** moves issues through the triage labels.

Work already spec'd and ticketed (an open `ready-for-agent` issue) starts at step 4. Trivial fixes and small continuations of in-flight work don't need the full pipeline: use judgment.
