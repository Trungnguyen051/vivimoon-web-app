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
  printf 'HEAD %s\nrun u\nconclusion success\n' "$sha" > "$t/ev/ci.txt"
  printf '\x89PNG\r\n\x1a\nrest' > "$t/ev/a.png"
  echo '## For the owner' > "$t/ev/stories.md"
  (cd "$t/ev" && eval "$*")
  "$script" "$t/ev" "$t/wt" 1 > /dev/null; local got=$?
  [ "$got" = "$want" ] && echo "ok   $label" || { echo "BAD  $label (exit $got, want $want)"; ok=1; }
}
expect 0 "complete evidence passes" true
expect 1 "criterion not quoted word for word" "printf '## 1. One criterion\n## 2. Two\n' > criteria.md"
expect 1 "missing criteria row" "printf '## 1. One criterion (spec: \"a line\")\n' > criteria.md"
expect 1 "output from an older commit" "printf 'HEAD 0000\n' > lint.txt"
expect 1 "output with no HEAD line" "echo ok > test.txt"
expect 1 "missing ci.txt" "rm ci.txt"
expect 1 "ci.txt of another commit" "printf 'HEAD 0000\nrun u\nconclusion success\n' > ci.txt"
expect 1 "CI run failed" "printf 'HEAD %s\nrun u\nconclusion failure\n' $sha > ci.txt"
expect 1 "missing typecheck.txt" "rm typecheck.txt"
expect 1 "JPG bytes in a .png" "printf '\xff\xd8\xff' > a.png"
expect 1 "a .jpg screenshot" "echo x > a.jpg"
expect 1 "stories changed, no stories.md" "rm stories.md"
expect 1 "stories.md with nothing for the owner" "echo s > stories.md"
expect 1 "a screenshot that may catch a transition" "echo 'await page.screenshot({ path });' > measure.mjs"
expect 1 "a screenshot that lets transitions run" "echo \"await page.screenshot({ path, animations: 'allow' });\" > measure.mjs"
expect 0 "a screenshot with transitions finished" "echo \"await page.screenshot({ path, animations: 'disabled' });\" > measure.mjs"
expect 1 "placeholder proof line" "printf '## 1. One criterion (spec: \"a line\")\nProof: [ ] -> done.\n## 2. Two\n' > criteria.md"
expect 1 "cited file not in the folder" "printf '## 1. One criterion (spec: \"a line\")\n## 2. Two: see \`story-tests.txt\`\n' > criteria.md"
expect 1 "code-review.md says the range was empty" "echo 'The range was empty, so I reviewed by hand.' > code-review.md"
expect 0 "code-review.md of a real range" "echo 'No findings in 3 commits.' > code-review.md"
expect 1 "ticked criterion whose proof says not met" "printf -- '- [x] One criterion (spec: \"a line\")\nProof: the radii differ.\n- [ ] Two\n' > criteria.md"
expect 0 "unticked criterion may say not met" "printf -- '- [ ] One criterion (spec: \"a line\")\nProof: not met yet.\n- [ ] Two\n' > criteria.md"
expect 0 "ticked criterion with a met proof" "printf -- '- [x] One criterion (spec: \"a line\")\nProof: measured 16px.\n- [x] Two\n' > criteria.md"
# The message says what to do, not only what is wrong.
rm -rf "$t/ev" && mkdir "$t/ev" && printf '## 1. One criterion (spec: "a line")\n## 2. Two: see `shots.png`\n' > "$t/ev/criteria.md"
for f in typecheck lint test; do printf 'HEAD %s\nok\n' "$sha" > "$t/ev/$f.txt"; done; echo '## For the owner' > "$t/ev/stories.md"
"$script" "$t/ev" "$t/wt" 1 | grep -q 'save the file in the folder root' && echo "ok   cited-file message says what to do" || { echo "BAD  cited-file message"; ok=1; }
printf '## 1. One criterion\n## 2. Two\n' > "$t/ev/criteria.md"
"$script" "$t/ev" "$t/wt" 1 | grep -q 'never the quoted criterion' && echo "ok   quote message says what to do" || { echo "BAD  quote message"; ok=1; }
expect 0 "cited file that exists" "echo m > m.txt; printf '## 1. One criterion (spec: \"a line\")\n## 2. Two: see \`m.txt\`\n' > criteria.md"
# A stale stamp on another .txt only warns: exit 0 and a WARN line.
rm -rf "$t/ev" && mkdir "$t/ev" && printf '## 1. One criterion (spec: "a line")\n## 2. Two\n' > "$t/ev/criteria.md"
for f in typecheck lint test; do printf 'HEAD %s\nok\n' "$sha" > "$t/ev/$f.txt"; done
printf 'HEAD %s\nconclusion success\n' "$sha" > "$t/ev/ci.txt"
printf '\x89PNG\r\n\x1a\nrest' > "$t/ev/a.png"; echo '## For the owner' > "$t/ev/stories.md"; printf 'HEAD 0000\n' > "$t/ev/orphans.txt"
out=$("$script" "$t/ev" "$t/wt" 1); got=$?
{ [ "$got" = 0 ] && echo "$out" | grep -q '^WARN: orphans.txt'; } && echo "ok   stale stamp on another .txt warns" || { echo "BAD  stale stamp warn (exit $got)"; ok=1; }
"$script" 2>/dev/null; [ $? -eq 2 ] && echo "ok   no arguments print usage" || { echo "BAD  no arguments"; ok=1; }
# No TICKET_BODY_FILE and no remote: GH_REPO comes from the main repo's origin (a fake gh prints what it saw).
mkdir "$t/bin" && printf '#!/bin/sh\necho "$GH_REPO" > "%s/repo"; printf -- "- [ ] Two\\n"\n' "$t" > "$t/bin/gh" && chmod +x "$t/bin/gh"
git -C "$t/wt" remote add origin https://github.com/acme/shop.git
(unset TICKET_BODY_FILE GH_REPO; PATH="$t/bin:$PATH" "$script" "$t/ev" "$t/wt" 1 >/dev/null)
[ "$(cat "$t/repo")" = acme/shop ] && echo "ok   GH_REPO defaults from origin" || { echo "BAD  GH_REPO default: $(cat "$t/repo")"; ok=1; }
# round-stories.sh: the owner's parts first, then each ticket's stories; a ticket with no stories.md says so, one with no folder stops it.
mkdir -p "$t/b/1" "$t/b/2" "$t/b/4" && printf '# one\n## New\nrow1\n## For the owner\npick1\n' > "$t/b/1/stories.md" && printf '# two\nrow2\n## For the owner\npick2\n' > "$t/b/2/stories.md"
out=$("$(dirname "$script")/round-stories.sh" "$t/b" 3 1 4 2)
{ [ "$(echo "$out" | grep -E 'pick|row|No story' | xargs)" = "pick1 No story changed. pick2" ] && [ "$(grep -E 'pick|row' "$t/b/stories-round3.md" | xargs)" = "pick1 pick2 row1 row2" ]; } && echo "ok   round-stories.sh" || { echo "BAD  round-stories.sh"; ok=1; }
"$(dirname "$script")/round-stories.sh" "$t/b" 3 1 9 2>/dev/null && { echo "BAD  round-stories.sh missing ticket"; ok=1; } || echo "ok   round-stories.sh stops on a missing ticket"
exit $ok
