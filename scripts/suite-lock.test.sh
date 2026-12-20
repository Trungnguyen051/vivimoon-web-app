#!/usr/bin/env bash
# Self-check for suite-lock.sh: plain run passes the exit code through, a set lock runs the command and keeps the file.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
dir="$(mktemp -d)"; trap 'rm -rf "$dir"' EXIT
fail() { echo "FAIL: $1" >&2; exit 1; }

out="$(env -u SUITE_LOCK "$here/suite-lock.sh" echo plain)" || fail "plain run"
[ "$out" = plain ] || fail "plain output: $out"
env -u SUITE_LOCK "$here/suite-lock.sh" sh -c 'exit 7'; [ $? -eq 7 ] || fail "plain exit code lost"

if command -v lockf >/dev/null; then
  out="$(SUITE_LOCK="$dir/lock" "$here/suite-lock.sh" echo locked)" || fail "locked run"
  [ "$out" = locked ] || fail "locked output: $out"
  [ -e "$dir/lock" ] || fail "lock file not used"
  SUITE_LOCK="$dir/lock" "$here/suite-lock.sh" sh -c 'exit 3'; [ $? -eq 3 ] || fail "locked exit code lost"
fi
"$here/suite-lock.sh" 2>/dev/null; [ $? -eq 2 ] || fail "no command should exit 2"
echo "suite-lock: ok"
