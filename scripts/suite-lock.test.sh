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
  # A held lock (an outer raw lockf, no marker) must time out, not hang; a nested take with the marker runs plainly.
  lockf -k "$dir/lock2" sleep 6 & sleep 1
  start=$SECONDS
  SUITE_LOCK="$dir/lock2" SUITE_LOCK_TIMEOUT=1 "$here/suite-lock.sh" echo never 2>/dev/null; [ $? -eq 75 ] || fail "held lock should exit 75"
  [ $((SECONDS - start)) -le 4 ] || fail "wait limit ignored"
  wait
  # The one that gives up says who holds the lock: the command and since when, with no folder outside the repo and no user name in it.
  root="$(cd "$here/.." && pwd)"
  held() { SUITE_LOCK="$dir/lock3" SUITE_LOCK_TIMEOUT=1 "$here/suite-lock.sh" echo never 2>&1 >/dev/null; }
  (cd "$here" && SUITE_LOCK="$dir/lock3" exec "$here/suite-lock.sh" sh -c 'sleep 4; : "$@"' - "$root/scripts/x.sh" "$HOME/else where/y.mjs") & sleep 1
  says="$(held)"
  case "$says" in *"sh -c sleep 4;"*scripts/x.sh" y.mjs, in "*", since "[0-9]*) ;; *) fail "the holder is not named: $says";; esac
  wait
  # Each shape of a path outside, and a backslash, which must not cut the start time off.
  for word in "--in=$HOME" "sleep 1 >$HOME/else where/b.log" "x;/else where/b" "-d @$HOME/elsewhere/b" '[/elsewhere/b' 'cat $HOME/elsewhere/b' "$(id -un)" 'a\cb\nc' $'two\nlines' $'\xff\xfe'; do
    SUITE_LOCK="$dir/lock4" "$here/suite-lock.sh" true "$word"; says="$(cat "$dir/lock4")"
    case "$says" in *"$HOME"*|*"$(id -un)"*|*else*where*|*"$dir"*) fail "a folder outside or a user name is in: $says";; esac
    case "$says" in [0-9]*" true "*", since "[0-9]*) ;; *) fail "the line is cut: $says";; esac
    [ "$(wc -l < "$dir/lock4")" -eq 1 ] || fail "more than one line: $says"
  done
  SUITE_LOCK="$dir/lock4" "$here/suite-lock.sh" true 'app/[locale]/about/(flow)/a.ts'
  grep -qF 'true app/[locale]/about/(flow)/a.ts' "$dir/lock4" || fail "a path in the repo is cut: $(cat "$dir/lock4")"
  # What a finished holder wrote names nobody: a raw lockf holds the lock now.
  lockf -k "$dir/lock3" sleep 3 & sleep 1
  says="$(held)"
  case "$says" in *y.mjs*) fail "a finished holder is named: $says";; *"raw lockf"*) ;; *) fail "raw lockf: $says";; esac
  wait
  out="$(SUITE_LOCK="$dir/lock" SUITE_LOCK_HELD=1 "$here/suite-lock.sh" echo nested)" || fail "nested run"
  [ "$out" = nested ] || fail "nested output: $out"
fi
"$here/suite-lock.sh" 2>/dev/null; [ $? -eq 2 ] || fail "no command should exit 2"
echo "suite-lock: ok"
