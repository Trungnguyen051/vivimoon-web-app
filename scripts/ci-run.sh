#!/usr/bin/env bash
# Waits for the full CI check of a pushed branch and prints `HEAD <sha>`, the run's link and its result; exits non-zero
# unless every check passed. A red run also names its failed jobs, and its pictures when ten or fewer failed, and says when only pictures are new or changed;
# a cancelled one says whether a newer push replaced it, and names no jobs. When GitHub starts two runs for one push and
# cancels the first, it waits for the second.
# The output is the branch's proof that the full suites ran (docs/agents/checks.md).
# A branch with an open PR gets a run on every push, so that run is the one waited for; a branch with none (a ticket
# branch of a multi-ticket build) has a run requested for it. Takes about 3 minutes: run it in the background,
# or from a subagent in the foreground with the Bash tool's `timeout` at 600000 (its default cuts the run off at 2).
# Usage: scripts/ci-run.sh <pushed branch>     Self-check: scripts/ci-run.test.sh
set -euo pipefail
branch=${1:?usage: ci-run.sh <pushed branch>}
sha=$(git ls-remote origin "refs/heads/$branch" | cut -f1)
[ -n "$sha" ] || { echo "ci-run: origin has no branch $branch; push it first" >&2; exit 2; }
newest() { gh run list --workflow ci.yml --branch "$branch" --commit "$sha" --event "$1" --limit 1 --json databaseId --jq '.[0].databaseId // empty'; }

before=
if [ -n "$(gh pr list --head "$branch" --state open --json number --jq '.[0].number // empty')" ]; then
  event=pull_request
else
  event=workflow_dispatch
  # A run already asked for at this commit is not the one about to be asked for.
  before=$(newest "$event")
  # Quiet: newer gh prints the run's link here, and the output must start with the HEAD line.
  gh workflow run ci.yml --ref "$branch" > /dev/null
fi

# The run shows up a few seconds after the push or the request, now and then a few minutes.
id=
for _ in $(seq 90); do
  id=$(newest "$event")
  [ -n "$id" ] && [ "$id" != "$before" ] && break
  id=
  sleep 2
done
[ -n "$id" ] || { echo "ci-run: the run for $branch at $sha never showed up (a PR that conflicts with its base gets no run)" >&2; exit 2; }

# `gh run watch` also ends when its connection drops: only the run's own status says it is over.
# 30 tries of 10 s, so the message below comes before a subagent's Bash `timeout` (600000).
while :; do
  for _ in $(seq 30); do
    gh run watch "$id" --interval 20 > /dev/null 2>&1 || true
    status=$(gh run view "$id" --json status --jq .status) || status=
    [ "$status" = completed ] && break
    sleep "${CI_RUN_PAUSE:-10}"
  done
  # Not "run this again": with no open PR that would ask for a second run.
  [ "$status" = completed ] || { echo "ci-run: no verdict, run $id is not over yet (status ${status:-unknown}). Next: gh run watch $id, then gh run view $id" >&2; exit 2; }
  conclusion=$(gh run view "$id" --json conclusion --jq .conclusion)
  twin=
  [ "$conclusion" != cancelled ] || twin=$(newest "$event") || twin=
  [ -n "$twin" ] && [ "$twin" != "$id" ] || break
  id=$twin
done
echo "HEAD $sha"
gh run view "$id" --json url,conclusion --jq '"run \(.url)", "conclusion \(.conclusion)"'
[ "$conclusion" = success ] && exit
# A cancelled run is no verdict on the code, so its jobs are not listed. A push while CI runs cancels the run before it.
if [ "$conclusion" = cancelled ]; then
  now=$(git ls-remote origin "refs/heads/$branch" | cut -f1) || now=
  if [ -n "$now" ] && [ "$now" != "$sha" ]; then
    echo "Replaced by a newer push ($now). Next: scripts/ci-run.sh $branch"
  else
    # Not `gh run rerun`: it would cancel the other run in its turn.
    echo "Cancelled, with no newer push seen: another run was asked for, or someone stopped it. Next: gh run list --workflow ci.yml --branch $branch --limit 3, and wait for a run in progress before asking for one."
  fi
  exit 1
fi

failed=$(gh run view "$id" --json jobs --jq '.jobs[] | select(.name != "checks" and (.conclusion | IN("success", "skipped") | not)) | .name')
echo "failed ${failed//$'\n'/, }"
# The failed jobs where every failure is a story with a new or different picture. Any other failure makes the two counts differ.
# `Z ` ends a line's time: the log repeats each error in a note without one, which must not count twice.
log=$(gh run view "$id" --log-failed) || true
pictures=$(awk -F'\t' '
  / FAIL |Vitest caught/ { failures[$1]++ }
  /Z (No existing reference screenshot found|Screenshot does not match the stored reference)/ { shots[$1]++ }
  END { for (job in failures) if (failures[job] == shots[job]) n++; print n + 0 }' <<< "$log")
# Each failed test by name, `picture` or `other` before it. Tests with the same error share one report, their FAIL lines one
# after the other. `gh` writes a colour's escape as `^[` when it is piped.
tests=$(sed -E $'s/(\x1b|\\^\\[)\\[[0-9;]*m//g' <<< "$log" | awk '
  function flush(  i) { for (i = 1; i <= n; i++) if (!seen[names[i]]++) print (isPicture ? "picture  " : "other  ") names[i]; n = isPicture = hasBody = 0 }
  !/Z / { next }
  / FAIL / { if (hasBody) flush(); sub(/.* FAIL +/, ""); names[++n] = $0; next }
  { hasBody = 1 }
  /Z (No existing reference screenshot found|Screenshot does not match the stored reference)/ { isPicture = 1 }
  END { flush() }')
# A changed picture looks the same as an unstable one, so a few are named; many are a redesign, and accept-pictures.sh lists them.
awk '/^picture / { names[++n] = $0 } END { if (n <= 10) for (i = 1; i <= n; i++) print names[i] }' <<< "$tests"
if [ -n "$failed" ] && [ "$pictures" -eq "$(wc -l <<< "$failed")" ]; then
  echo "Only new or changed pictures. Next: scripts/accept-pictures.sh $id, then look at every sheet of node scripts/picture-sheets.mjs."
else
  # By name: beside many pictures it is easily missed.
  sed -n 's/^other  /  /p' <<< "$tests"
  echo "Not only pictures. Next: gh run view $id --log-failed, narrowed with grep."
fi
exit 1
