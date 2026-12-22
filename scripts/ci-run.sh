#!/usr/bin/env bash
# Runs the full CI check on a pushed branch that has no PR (a ticket branch of a multi-ticket build) and waits for it.
# Prints `HEAD <sha>`, the run's link and its result, and exits non-zero unless every check passed: the output is the
# branch's proof that the full suites ran (docs/agents/checks.md). Takes about 3 minutes: run it in the background.
# Usage: scripts/ci-run.sh <pushed branch>
set -euo pipefail
branch=${1:?usage: ci-run.sh <pushed branch>}
sha=$(git ls-remote origin "refs/heads/$branch" | cut -f1)
[ -n "$sha" ] || { echo "ci-run: origin has no branch $branch; push it first" >&2; exit 2; }
since=$(date -u +%Y-%m-%dT%H:%M:%SZ)
# Quiet: newer gh prints the run's link here, and the output must start with the HEAD line.
gh workflow run ci.yml --ref "$branch" > /dev/null

# The run shows up a few seconds after it is requested.
id=
for _ in $(seq 30); do
  id=$(gh run list --workflow ci.yml --branch "$branch" --event workflow_dispatch --commit "$sha" --created ">=$since" --limit 1 --json databaseId --jq '.[0].databaseId // empty')
  [ -n "$id" ] && break
  sleep 2
done
[ -n "$id" ] || { echo "ci-run: the run for $branch never showed up" >&2; exit 2; }

gh run watch "$id" --interval 20 > /dev/null || true
echo "HEAD $sha"
gh run view "$id" --json url,conclusion --jq '"run \(.url)", "conclusion \(.conclusion)"'
[ "$(gh run view "$id" --json conclusion --jq .conclusion)" = success ]
