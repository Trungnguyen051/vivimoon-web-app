#!/usr/bin/env bash
# Runs a command once this Mac is quiet: the 1-minute load is under the number of cores and no node process runs
# vitest or a build. It holds the machine-wide lock (suite-lock.sh) from the wait to the end of the command, so
# two waiting sessions cannot both see "quiet" and start together.
# Exits 1 with the reason when that takes over WHEN_QUIET_TIMEOUT seconds (default 300): the caller decides.
# Usage: scripts/when-quiet.sh npm run build     Self-check: scripts/when-quiet.test.sh
# shortcut: vitest started directly takes no lock, so it can still start during a build; when that happens, have the guard hook ask for this script.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
[ "$#" -gt 0 ] || { echo "usage: when-quiet.sh <command...>" >&2; exit 2; }
limit="${WHEN_QUIET_TIMEOUT:-300}"

if [ "$1" != --locked ]; then
  export SUITE_LOCK="${SUITE_LOCK:-$HOME/vivimoon-build-evidence/.suite.lock}"
  rc=0; SUITE_LOCK_TIMEOUT="$limit" "$here/suite-lock.sh" "$here/when-quiet.sh" --locked "$(($(date +%s) + limit))" "$@" || rc=$?
  [ "$rc" -ne 75 ] || rc=1 # the lock was never free; suite-lock.sh has said so
  exit "$rc"
fi

deadline="$2"; shift 2
cores="$(sysctl -n hw.ncpu)"
while :; do
  load="$(LC_ALL=C sysctl -n vm.loadavg | awk '{ print $2 }')"
  # The program first, then its arguments: a shell or an agent whose text says "next build" is no build.
  # A running Next build renames itself to "next-build (v…)".
  # Storybook keeps an idle "addon-vitest" process after a test run in its page: that one is no vitest run.
  busy="$(ps -Ao args= | LC_ALL=C awk '($1 ~ /(^|\/)node$/ && /vitest|next build/ && !/addon-vitest/) || $1 == "next-build" { if (!n++) print substr($0, 1, 150) }')"
  if [ -n "$busy" ]; then why="this still runs: $busy"
  elif awk -v load="$load" -v cores="$cores" 'BEGIN { exit !(load >= cores) }'; then why="the load is $load on $cores cores"
  else exec "$@"; fi
  [ "$(date +%s)" -lt "$deadline" ] || { echo "when-quiet: gave up after ${limit}s, $why" >&2; exit 1; }
  sleep 2
done
