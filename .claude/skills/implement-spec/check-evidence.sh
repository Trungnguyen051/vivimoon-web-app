#!/usr/bin/env bash
# Checks a ticket's evidence folder for the mechanical misses that failed reviews in #365.
# Usage: check-evidence.sh <evidence-folder> <worktree> <ticket>
#   TICKET_BODY_FILE  read the ticket body from this file instead of `gh issue view`
#   BASE              the ref the branch's diff is taken against (default origin/master)
# Exit 0 when every check passes; otherwise prints each failure and exits 1.
set -u
dir=$1 wt=$2 ticket=$3
fails=0
fail() { echo "FAIL: $*"; fails=$((fails + 1)); }

if [ -n "${TICKET_BODY_FILE:-}" ]; then body=$(cat "$TICKET_BODY_FILE")
else body=$(gh issue view "$ticket" --json body -q .body) || { echo "FAIL: cannot read ticket #$ticket"; exit 1; }
fi

# 1. Every `- [ ]` criterion of the ticket is quoted word for word in criteria.md.
if [ ! -f "$dir/criteria.md" ]; then fail "criteria.md is missing"
else
  while IFS= read -r c; do
    grep -qF -- "$c" "$dir/criteria.md" || fail "criteria.md does not quote: $c"
  done < <(printf '%s\n' "$body" | sed -n 's/^[[:space:]]*- \[[ xX]\] //p' | tr -d '\r')
fi

# 2. Each check output starts with `HEAD <sha>` of the worktree's HEAD (test-visual.txt only when present).
head=$(git -C "$wt" rev-parse HEAD) || exit 1
for f in typecheck lint test test-visual; do
  p="$dir/$f.txt"
  if [ ! -f "$p" ]; then [ "$f" = test-visual ] || fail "$f.txt is missing"; continue; fi
  [ "$(head -n 1 "$p")" = "HEAD $head" ] || fail "$f.txt does not start with 'HEAD $head'"
done

# 3. Screenshots are real PNGs; a JPG is a fail.
for p in "$dir"/*.png; do
  [ -e "$p" ] || continue
  [ "$(head -c 8 "$p" | xxd -p)" = 89504e470d0a1a0a ] || fail "$(basename "$p") is not a PNG"
done
for p in "$dir"/*.jpg "$dir"/*.jpeg; do [ -e "$p" ] && fail "$(basename "$p") is a JPG; save PNG"; done

# 4. A diff that touches stories has stories.md.
if git -C "$wt" diff --name-only "$(git -C "$wt" merge-base HEAD "${BASE:-origin/master}")" HEAD | grep -q '\.stories\.tsx$'; then
  [ -f "$dir/stories.md" ] || fail "the diff changes stories and stories.md is missing"
fi

[ "$fails" -eq 0 ] && echo "evidence OK" || exit 1
