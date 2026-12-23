#!/usr/bin/env bash
# Self-check of accept-pictures.sh, with a stand-in `gh` that "downloads" what two CI batches would upload.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
mkdir "$work/bin" "$work/repo"

cat > "$work/bin/gh" <<'EOF'
#!/usr/bin/env bash
# gh pr merge --disable-auto: noted, so the check below can see it was asked.
if [ "$1 $2" = "pr merge" ]; then echo "$*" > "$GH_CALLS"; exit "${GH_MERGE_EXIT:-0}"; fi
# gh pr view: what auto-merge is set to; empty when it is off.
if [ "$1 $2" = "pr view" ]; then echo "${GH_AUTO-on}"; exit "${GH_VIEW_EXIT:-0}"; fi
# gh run download <run> --pattern <p> --dir <dir>
dir=${*: -1}
a="$dir/picture-changes-1/components/commerce/card.stories.tsx"
b="$dir/picture-changes-3/stories/home.stories.tsx"
mkdir -p "$a" "$b"
echo new-look > "$a/Default-1-actual-chromium-linux.png"
echo the-diff > "$a/Default-1-diff-chromium-linux.png"
echo first-shot > "$b/Mobile-1-reference-chromium-linux.png"
echo copy > "$dir/picture-changes-1/4c7a3cd8c3e7.png"
EOF
chmod +x "$work/bin/gh"

cd "$work/repo"
mkdir -p components/commerce/__screenshots__/card.stories.tsx
echo old-look > components/commerce/__screenshots__/card.stories.tsx/Default-1-chromium-linux.png
out=$(GH_CALLS="$work/calls" PATH="$work/bin:$PATH" "$here/accept-pictures.sh" 123)

fail() { echo "FAIL: $1"; echo "$out"; exit 1; }
[ "$(cat components/commerce/__screenshots__/card.stories.tsx/Default-1-chromium-linux.png)" = new-look ] || fail "a changed picture replaces its baseline"
[ "$(cat stories/__screenshots__/home.stories.tsx/Mobile-1-chromium-linux.png)" = first-shot ] || fail "a new story's picture becomes its baseline"
[ "$(find . -type f | wc -l | tr -d ' ')" = 2 ] || fail "nothing else is written (the diff and the hashed copy stay out)"
grep -q '^changed  components/commerce/__screenshots__/card.stories.tsx/Default-1-chromium-linux.png  diff: .*Default-1-diff-chromium-linux.png$' <<< "$out" || fail "a changed picture is listed with its diff"
grep -q '^new      stories/__screenshots__/home.stories.tsx/Mobile-1-chromium-linux.png$' <<< "$out" || fail "a new picture is listed"
grep -q '^2 picture(s) put in place from run 123' <<< "$out" || fail "the count is printed"
[ "$(cat "$work/calls")" = "pr merge --disable-auto" ] || fail "auto-merge is turned off for the branch's PR"
grep -q '^Auto-merge is off' <<< "$out" || fail "turning auto-merge off is reported"
warned=$(GH_MERGE_EXIT=1 GH_CALLS="$work/calls" PATH="$work/bin:$PATH" "$here/accept-pictures.sh" 123 2>&1 >/dev/null)
grep -q '^Could not turn auto-merge off' <<< "$warned" || fail "a switch-off that failed is said out loud"
rm "$work/calls"
out=$(GH_AUTO= GH_CALLS="$work/calls" PATH="$work/bin:$PATH" "$here/accept-pictures.sh" 123 2>&1)
! grep -qi 'auto-merge' <<< "$out" && [ ! -e "$work/calls" ] || fail "a PR never set to merge itself is left alone, in silence"
out=$(GH_AUTO= GH_VIEW_EXIT=1 GH_MERGE_EXIT=1 GH_CALLS="$work/calls" PATH="$work/bin:$PATH" "$here/accept-pictures.sh" 123 2>&1)
grep -q '^Could not turn auto-merge off' <<< "$out" || fail "a PR that cannot be read is not taken for one with auto-merge off"
echo "accept-pictures OK"
