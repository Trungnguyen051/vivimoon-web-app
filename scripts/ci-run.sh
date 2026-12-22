#!/usr/bin/env bash
# Waits for the full CI check of a pushed branch and prints `HEAD <sha>`, the run's link and its result; exits non-zero
# unless every check passed. The output is the branch's proof that the full suites ran (docs/agents/checks.md).
# A branch with an open PR gets a run on every push, so that run is the one waited for; a branch with none (a ticket
# branch of a multi-ticket build) has a run requested for it. Takes about 3 minutes: run it in the background,
# or from a subagent in the foreground with the Bash tool's `timeout` at 600000 (its default cuts the run off at 2).
# Usage: scripts/ci-run.sh <pushed branch>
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

gh run watch "$id" --interval 20 > /dev/null || true
echo "HEAD $sha"
gh run view "$id" --json url,conclusion --jq '"run \(.url)", "conclusion \(.conclusion)"'
[ "$(gh run view "$id" --json conclusion --jq .conclusion)" = success ]
