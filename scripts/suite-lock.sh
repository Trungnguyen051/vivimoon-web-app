#!/usr/bin/env bash
# Runs a command under the machine-wide suite lock when SUITE_LOCK names the lock file, plainly otherwise
# (CI and the owner leave it unset). macOS has no flock, so lockf: -k keeps the file, -t stops the wait, -s because its own message prints the file's path.
# SUITE_LOCK_HELD marks a held lock, so a nested call (npm script inside an npm script) runs plainly.
# SUITE_LOCK_TIMEOUT: seconds to wait for the lock (default 1800, a real queue behind other agents' suites).
# The lock file says who holds it: a process id, then the command, its folder in the repo and the start time.
# Usage: scripts/suite-lock.sh <command...>     Self-check: scripts/suite-lock.test.sh
set -euo pipefail
[ "$#" -gt 0 ] || { echo "usage: suite-lock.sh <command...>" >&2; exit 2; }

# The command as others may read it. A path in the repo starts at its main folder; an argument that is a path elsewhere keeps its
# last name only; any other argument ends where such a path starts in it. The user's name becomes "...".
described() {
  local root word what='' where="$PWD/"
  root="$(git -C "$(dirname "$0")" rev-parse --path-format=absolute --git-common-dir 2>/dev/null || true)"
  root="${root%.git}" # ends in "/": bash 3.2 ends a pattern at a "/" written in it
  for word in "$@"; do
    word="${word//$'\n'/ }"
    [ -z "$root" ] || word="${word//"$root"/}"
    case "$word" in
      /*) word="${word##*/}" ;;
      *) word="$(printf '%s\n' "$word" | LC_ALL=C sed -E 's#(^|[^]A-Za-z0-9_.)-])(~|/|\$HOME).*#\1...#')" ;;
    esac
    what="$what $word"
  done
  case "$where" in
    "$root") where=', in the main folder' ;;
    "${root:-none}"*) where="${where#"$root"}"; where=", in ${where%/}" ;;
    *) where='' ;;
  esac
  what="$(printf '%s\n' "${what# }" | LC_ALL=C cut -c1-150)$where"
  printf '%s' "${what//"$(id -un)"/...}"
}

if [ -n "${SUITE_LOCK:-}" ] && [ -z "${SUITE_LOCK_HELD:-}" ]; then
  export SUITE_LOCK_HELD=1
  # exec keeps the process id, so a line whose process is gone is an old one.
  # shellcheck disable=SC2016
  rc=0; lockf -k -s -t "${SUITE_LOCK_TIMEOUT:-1800}" "$SUITE_LOCK" \
    sh -c 'printf "%s %s, since %s\n" "$$" "$0" "$(date "+%H:%M:%S on %d %b")" > "$SUITE_LOCK"; exec "$@"' "$(described "$@")" "$@" || rc=$?
  # lockf exits 75 (EX_TEMPFAIL) on timeout; the command could return 75 too, so the message says "or".
  if [ "$rc" -eq 75 ]; then
    pid=''; holder=''; read -r pid holder < "$SUITE_LOCK" || true
    if [ -z "$holder" ] || ! kill -0 "$pid" 2>/dev/null; then holder='the lock does not say, is it a raw lockf?'; fi
    echo "suite-lock: gave up waiting ${SUITE_LOCK_TIMEOUT:-1800}s for the suite lock (or the command exited 75). Who holds it: $holder" >&2
  fi
  exit "$rc"
fi
exec "$@"
