#!/usr/bin/env bash
# Puts the pictures a CI run drew for its failing and new stories in place as their baselines: nothing is shot twice, and
# no machine but CI draws a baseline (docs/agents/checks.md). Look at every sheet of scripts/picture-sheets.mjs before you commit. A picture you
# did not mean to change is a bug in your change, not a baseline to accept. It also turns auto-merge off for the branch's PR.
# Usage: scripts/accept-pictures.sh <run id>, from the repo root.     Self-check: scripts/accept-pictures.test.sh
set -euo pipefail
run=${1:?usage: accept-pictures.sh <run id>}
from=$(mktemp -d)
gh run download "$run" --pattern 'picture-changes-*' --dir "$from"

# CI saves <folder>/<story file>/<story>-actual-chromium-linux.png for a picture that changed and ...-reference-... for a
# story with no baseline yet; the baseline of both is <folder>/__screenshots__/<story file>/<story>-chromium-linux.png.
count=0
while IFS= read -r shot; do
  rel=${shot#"$from"/*/}
  stories=$(dirname "$rel")
  name=$(basename "$rel")
  kind=changed; [[ $name == *-reference-chromium-linux.png ]] && kind=new
  baseline="$(dirname "$stories")/__screenshots__/$(basename "$stories")/${name/-actual-chromium/-chromium}"
  baseline=${baseline/-reference-chromium/-chromium}
  mkdir -p "$(dirname "$baseline")"
  cp "$shot" "$baseline"
  if [ "$kind" = changed ]; then echo "changed  $baseline  diff: ${shot/-actual-chromium/-diff-chromium}"; else echo "new      $baseline"; fi
  count=$((count + 1))
done < <(find "$from" -type f \( -name '*-actual-chromium-linux.png' -o -name '*-reference-chromium-linux.png' \) | sort)
echo "$count picture(s) put in place from run $run. A size change has no diff picture: compare the two by eye."
# A PR that changes a baseline waits for the owner, so one that was set to merge itself no longer may.
if [ "$count" -gt 0 ]; then
  if auto=$(gh pr view --json autoMergeRequest --jq '.autoMergeRequest // empty' 2>&1) && [ -z "$auto" ]; then
    : # The PR was never set to merge itself.
  elif gh pr merge --disable-auto > /dev/null 2>&1; then
    echo "Auto-merge is off for this branch's PR: it now waits for the owner (docs/agents/checks.md)."
  else
    echo "Could not turn auto-merge off (expected when this branch has no PR). If it has a PR set to merge itself, run 'gh pr merge --disable-auto' before you push." >&2
  fi
fi
