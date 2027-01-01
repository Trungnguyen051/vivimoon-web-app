#!/usr/bin/env bash
# Runs a command once this Mac is quiet: the 1-minute load is under the number of cores and no node process runs
# vitest or a build. It waits for quiet without the machine-wide lock (suite-lock.sh), takes it, and looks once more:
# busy by then, it lets go and waits again. The command runs under the lock, so two waiting sessions cannot start together,
# and one that only waits holds up nobody.
# Exits 1 with the reason when that takes over WHEN_QUIET_TIMEOUT seconds (default 300): the caller decides.
# Usage: scripts/when-quiet.sh npm run build     Self-check: scripts/when-quiet.test.sh
# shortcut: a vitest run of named files may start without this script, so it can still start during a build; the guard hook sends only `--changed` here.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
[ "$#" -gt 0 ] || { echo "usage: when-quiet.sh <command...>" >&2; exit 2; }
limit="${WHEN_QUIET_TIMEOUT:-300}"
cores="$(sysctl -n hw.ncpu)"

# Sets `why` when the Mac is busy.
quiet() {
  local load busy
  load="$(LC_ALL=C sysctl -n vm.loadavg | awk '{ print $2 }')"
  # The program first, then its arguments: a shell or an agent whose text says "next build" is no build.
  # A running Next build renames itself to "next-build (v…)".
  # Storybook keeps an idle "addon-vitest" process after a test run in its page: that one is no vitest run.
  busy="$(ps -Ao args= | LC_ALL=C awk '($1 ~ /(^|\/)node$/ && /vitest|next build/ && !/addon-vitest/) || $1 == "next-build" { if (!n++) print substr($0, 1, 150) }')"
  if [ -n "$busy" ]; then why="this still runs: $busy"; return 1; fi
  if awk -v load="$load" -v cores="$cores" 'BEGIN { exit !(load >= cores) }'; then why="the load is $load on $cores cores"; return 1; fi
}

# Under the lock: the second look. The mark goes away only when the command starts, so its exit code is never read as ours,
# or when the one that waited was stopped: then the command must not run.
if [ -n "${WHEN_QUIET_MARK:-}" ]; then
  [ -e "$WHEN_QUIET_MARK" ] || exit 1
  quiet || exit 76
  rm -f "$WHEN_QUIET_MARK"; unset WHEN_QUIET_MARK
  exec "$@"
fi

export SUITE_LOCK="${SUITE_LOCK:-$HOME/vivimoon-build-evidence/.suite.lock}"
mark="$(mktemp)"; trap 'rm -f "$mark"' EXIT
deadline="$(($(date +%s) + limit))"
while :; do
  if quiet; then
    left="$((deadline - $(date +%s)))"; [ "$left" -gt 0 ] || left=0
    rc=0; WHEN_QUIET_MARK="$mark" SUITE_LOCK_TIMEOUT="$left" "$here/suite-lock.sh" "$here/when-quiet.sh" "$@" || rc=$?
    [ -e "$mark" ] || exit "$rc"
    [ "$rc" -ne 75 ] || exit 1 # the lock was never free; suite-lock.sh has said so
    [ "$rc" -eq 76 ] || exit "$rc"
    why='it got busy again while this waited for the lock'
  fi
  [ "$(date +%s)" -lt "$deadline" ] || { echo "when-quiet: gave up after ${limit}s, $why" >&2; exit 1; }
  sleep 2
done
