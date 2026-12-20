#!/usr/bin/env bash
# Runs a command under the machine-wide suite lock when SUITE_LOCK names the lock file, plainly otherwise
# (CI and the owner leave it unset). macOS has no flock, so lockf: -k keeps the file, and it waits its turn.
# Usage: scripts/suite-lock.sh <command...>     Self-check: scripts/suite-lock.test.sh
set -euo pipefail
[ "$#" -gt 0 ] || { echo "usage: suite-lock.sh <command...>" >&2; exit 2; }
if [ -n "${SUITE_LOCK:-}" ]; then exec lockf -k "$SUITE_LOCK" "$@"; fi
exec "$@"
