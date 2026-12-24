#!/usr/bin/env bash
# Checks a ticket's evidence folder for the mechanical misses that failed reviews in #365.
# Usage: check-evidence.sh <evidence-folder> <worktree> <ticket>
#   TICKET_BODY_FILE  read the ticket body from this file instead of `gh issue view`
#   GH_REPO           owner/repo for `gh` (default: taken from the main repo's origin)
#   BASE              the ref the branch's diff is taken against (default origin/master)
# Exit 0 when every check passes; otherwise prints each failure and exits 1.
set -u
[ "$#" -ge 3 ] || { sed -n '2,3p' "$0" | sed 's/^# *//' >&2; exit 2; }
dir=$1 wt=$2 ticket=$3
fails=0
fail() { echo "FAIL: $*"; fails=$((fails + 1)); }

if [ -n "${TICKET_BODY_FILE:-}" ]; then body=$(cat "$TICKET_BODY_FILE")
else
  if [ -z "${GH_REPO:-}" ]; then # a worktree can have no remote; the main repo's config still names origin
    url=$(git --git-dir="$(git -C "$wt" rev-parse --path-format=absolute --git-common-dir 2>/dev/null)" config remote.origin.url 2>/dev/null) &&
      GH_REPO=$(printf '%s' "$url" | sed -E 's#^.*[:/]([^/:]+/[^/]+)$#\1#; s#\.git$##') && export GH_REPO
  fi
  body=$(gh issue view "$ticket" --json body -q .body) || { echo "FAIL: cannot read ticket #$ticket (set GH_REPO=owner/repo)"; exit 1; }
fi

# 1. Every `- [ ]` criterion of the ticket is quoted word for word in criteria.md.
if [ ! -f "$dir/criteria.md" ]; then fail "criteria.md is missing"
else
  while IFS= read -r c; do
    grep -qF -- "$c" "$dir/criteria.md" || fail "criteria.md does not quote: $c (restore the quote from the ticket; edit proof lines only, never the quoted criterion)"
  done < <(printf '%s\n' "$body" | sed -n 's/^[[:space:]]*- \[[ xX]\] //p' | tr -d '\r')
fi

# 1b. No placeholder proof line, and every file named in backticks is in the folder.
if [ -f "$dir/criteria.md" ]; then
  ph=$(grep -nE 'Proof:[[:space:]]*\[[ xX]?\]|TODO|TBD' "$dir/criteria.md") && fail "criteria.md has a placeholder: $ph"
  while IFS= read -r f; do
    [ -e "$dir/$f" ] || fail "criteria.md cites $f, which is not in the folder (save the file in the folder root first, or cite it without backticks; pictures go in the root, not a subfolder)"
  done < <(grep -oE '`[A-Za-z0-9_.-]+\.(txt|md|png|json|log|webm|mp4|html)`' "$dir/criteria.md" | tr -d '`' | sort -u)
fi

# 1c. code-review.md reviewed a real range: a report that says it was empty came from the wrong checkout.
if [ -f "$dir/code-review.md" ] && grep -qiE '(range|diff) (was|is) empty|empty (range|diff)|no commits (ahead|in the range)' "$dir/code-review.md"; then
  fail "code-review.md says the range was empty (rerun code-review as: cd <worktree>, target <integration branch>...<ticket branch>)"
fi

# 1d. A ticked criterion (`[x]`) whose proof lines say it is not met was ticked by mistake.
if [ -f "$dir/criteria.md" ]; then
  bad=$(awk '/^[[:space:]]*(- |## .*)?\[[xX]\]/ {t=1; next} /^[[:space:]]*(- \[ \]|## )/ {t=0} t && tolower($0) ~ /not met|differ|cannot hold/ {print NR": "$0}' "$dir/criteria.md")
  [ -z "$bad" ] || fail "criteria.md ticks a criterion whose proof says it is not met ($bad): untick it, or fix the code"
fi

# 2. Each check output starts with `HEAD <sha>` of the worktree's HEAD; ci.txt (scripts/ci-run.sh) also ends green.
head=$(git -C "$wt" rev-parse HEAD) || exit 1
for f in typecheck lint test ci; do
  p="$dir/$f.txt"
  if [ ! -f "$p" ]; then fail "$f.txt is missing"; continue; fi
  [ "$(head -n 1 "$p")" = "HEAD $head" ] || fail "$f.txt does not start with 'HEAD $head'"
done
[ ! -f "$dir/ci.txt" ] || grep -qx 'conclusion success' "$dir/ci.txt" || fail "ci.txt does not say 'conclusion success' (fix what CI failed, push, rerun scripts/ci-run.sh)"

# 2b. Any other stamped *.txt at an older HEAD is a warning (the four above already fail).
for p in "$dir"/*.txt; do
  [ -e "$p" ] || continue
  case $(basename "$p") in typecheck.txt|lint.txt|test.txt|ci.txt) continue ;; esac
  l=$(head -n 1 "$p")
  case "$l" in "HEAD $head") ;; "HEAD "*) echo "WARN: $(basename "$p") is stamped '$l', not HEAD $head" ;; esac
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
[ ! -f "$dir/stories.md" ] || grep -q '^## For the owner' "$dir/stories.md" || fail "stories.md has no '## For the owner' section (choices to confirm and known differences, or \"none\")"

# 5. As many `animations: 'disabled'` as screenshot calls, so none is shot half way through a transition.
for p in "$dir"/*.mjs; do
  [ -e "$p" ] || continue
  [ "$(grep -oE "animations: ?['\"]disabled" "$p" | wc -l)" -ge "$(grep -oF '.screenshot(' "$p" | wc -l)" ] || fail "$(basename "$p") has a screenshot() without animations: 'disabled' (add it to each call and shoot again)"
done

[ "$fails" -eq 0 ] && echo "evidence OK" || exit 1
