#!/usr/bin/env bash
# Runs a command under the machine-wide suite lock when SUITE_LOCK names the lock file, plainly otherwise
# (CI and the owner leave it unset). macOS has no flock, so lockf: -k keeps the file, -t stops the wait.
# SUITE_LOCK_HELD marks a held lock, so a nested call (npm script inside an npm script) runs plainly.
# SUITE_LOCK_TIMEOUT: seconds to wait for the lock (default 1800, a real queue behind other agents' suites).
# Usage: scripts/suite-lock.sh <command...>     Self-check: scripts/suite-lock.test.sh
set -euo pipefail
[ "$#" -gt 0 ] || { echo "usage: suite-lock.sh <command...>" >&2; exit 2; }
if [ -n "${SUITE_LOCK:-}" ] && [ -z "${SUITE_LOCK_HELD:-}" ]; then
  export SUITE_LOCK_HELD=1
  rc=0; lockf -k -t "${SUITE_LOCK_TIMEOUT:-1800}" "$SUITE_LOCK" "$@" || rc=$?
  # lockf exits 75 (EX_TEMPFAIL) on timeout; the command could return 75 too, so the message says "or".
  [ "$rc" -ne 75 ] || echo "suite-lock: gave up waiting ${SUITE_LOCK_TIMEOUT:-1800}s for $SUITE_LOCK (or the command exited 75); is a raw lockf holding it?" >&2
  exit "$rc"
fi
exec "$@"
