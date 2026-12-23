#!/usr/bin/env bash
# Writes <build folder>/stories-round<N>.md from the tickets' stories.md files and prints its "For the owner" part,
# so the build session reports a round without opening a ticket's folder.
# Usage: round-stories.sh <build evidence folder> <round> <ticket>...
set -euo pipefail
[ "$#" -ge 3 ] || { sed -n '4p' "$0" | sed 's/^# *//' >&2; exit 2; }
dir=$1 round=$2; shift 2
for t; do [ -d "$dir/$t" ] || { echo "round-stories: no folder $dir/$t" >&2; exit 1; }; done
# A ticket that changes no story has no stories.md (check-evidence.sh asks for one only then).
part() { [ -f "$2" ] || { [ "$1" = 1 ] && echo "No story changed."; return 0; }; awk -v want="$1" '/^## /{own = /^## For the owner/; if (own) next} own == want' "$2"; }

owner=$(echo "## For the owner"; for t; do printf '\n### #%s\n' "$t"; part 1 "$dir/$t/stories.md"; done)
{ printf '# Round %s\n\n%s\n' "$round" "$owner"; for t; do echo; part 0 "$dir/$t/stories.md"; done; } > "$dir/stories-round$round.md"
echo "$owner"
