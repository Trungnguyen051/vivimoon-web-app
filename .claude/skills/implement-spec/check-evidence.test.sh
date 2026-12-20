#!/usr/bin/env bash
# Self-check for check-evidence.sh: one passing folder, then each failure it must catch.
set -u
script="$(cd "$(dirname "$0")" && pwd)/check-evidence.sh"
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
git init -q "$t/wt" && cd "$t/wt"
git -c user.email=t@t -c user.name=t commit -q --allow-empty -m base && git branch -q base
echo x > a.stories.tsx && git add . && git -c user.email=t@t -c user.name=t commit -q -m story
sha=$(git rev-parse HEAD)
printf '## Acceptance criteria\n\n- [ ] One criterion (spec: "a line")\n- [ ] Two\n' > "$t/body"
export TICKET_BODY_FILE="$t/body" BASE=base

ok=0
expect() { # expect <0|1> <label> <setup...>
  local want=$1 label=$2; shift 2
  rm -rf "$t/ev" && mkdir "$t/ev"
  printf '## 1. One criterion (spec: "a line")\n## 2. Two\n' > "$t/ev/criteria.md"
  for f in typecheck lint test; do printf 'HEAD %s\nok\n' "$sha" > "$t/ev/$f.txt"; done
  printf '\x89PNG\r\n\x1a\nrest' > "$t/ev/a.png"
  echo s > "$t/ev/stories.md"
  (cd "$t/ev" && eval "$*")
  "$script" "$t/ev" "$t/wt" 1 > /dev/null; local got=$?
  [ "$got" = "$want" ] && echo "ok   $label" || { echo "BAD  $label (exit $got, want $want)"; ok=1; }
}
expect 0 "complete evidence passes" true
expect 1 "criterion not quoted word for word" "printf '## 1. One criterion\n## 2. Two\n' > criteria.md"
expect 1 "missing criteria row" "printf '## 1. One criterion (spec: \"a line\")\n' > criteria.md"
expect 1 "output from an older commit" "printf 'HEAD 0000\n' > lint.txt"
expect 1 "output with no HEAD line" "echo ok > test.txt"
expect 1 "stale test-visual.txt" "echo ok > test-visual.txt"
expect 1 "missing typecheck.txt" "rm typecheck.txt"
expect 1 "JPG bytes in a .png" "printf '\xff\xd8\xff' > a.png"
expect 1 "a .jpg screenshot" "echo x > a.jpg"
expect 1 "stories changed, no stories.md" "rm stories.md"
exit $ok
