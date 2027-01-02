#!/usr/bin/env bash
# `git push`, once the repo-wide guards (tests/) have passed on what goes up. They read the whole source, so no test beside a change
# sees what they see, and CI says so only minutes later. The hook .claude/hooks/guard-bash.mjs sends every push here.
# A branch under throwaway/ is pushed without them: it may be broken on purpose.
# Usage: scripts/push.sh [what git push takes]
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
if [[ $(git branch --show-current) != throwaway/* ]]; then
  [ -z "$(git status --porcelain)" ] || { echo "push: commit first, so that the guards test what goes up:" >&2; git status --short >&2; exit 1; }
  out=$(mktemp)
  npx vitest run --project unit tests > "$out" 2>&1 || { grep -E 'FAIL|Error:|Tests ' "$out" >&2 || tail -20 "$out" >&2; echo "push: nothing was pushed; the full output is in $out" >&2; exit 1; }
fi
git push "$@"
