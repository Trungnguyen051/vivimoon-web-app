# Keep context small (every build, fix, plan and review session)

What enters your context is paid for on every later step.

1. **Diffs:** `git diff --stat` first, then only the files you need. Always leave out noise: `-- . ':!**/__screenshots__/**' ':!package-lock.json' ':!docs'` (keep `docs` when docs are the change). A big branch is reviewed by area, one reviewer each, never as one diff.
2. **Too-big output saved to a file:** do not read it back whole. Narrow the command (grep, --jq, head) or read a part with offset and limit.
3. **Files:** search, then read the part. zsh stops a command on an unquoted pattern that matches no file: quote every pattern (`--include='*.tsx'`), and look for files with `find . -name '*.txt'`. Write `"${B}:path"` in `git show`: zsh reads `$B:app` as a modifier, inside quotes too. Do not print several whole files in one command. Big ones to grep, never read whole: the dictionaries (`vi.ts`, `en.ts`), `docs/backend-expectations.md`, `GLOSSARY.md`, `app/globals.css`.
4. **Tests and CI:** write full output to a file and print only the summary and the failures. `gh`: use `--json` with `--jq`; `gh pr checks | cut -f1,2`.
5. **Delegate** wide searches, library source reading and log digging to a subagent that returns a short answer. A `cd` lasts, and a subagent starts where your shell is: `cd` back to your worktree before you start one or run git.
6. **One session, one job** (a ticket or one feedback round). At 60% context (about 240k tokens: the bar counts against the 400k size where Claude Code summarizes by itself, not against the model's 1M), write a short handoff file, run `npm run typecheck` before the commit you hand over, report to the orchestrator and stop.
