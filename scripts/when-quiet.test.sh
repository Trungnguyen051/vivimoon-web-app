#!/usr/bin/env bash
# Self-check for when-quiet.sh: node running vitest or a build holds a command up, a shell that only names them does not.
# `ps` shows the real rows of the processes started here and no others, and the load is a set number, so other sessions change nothing.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
dir="$(mktemp -d)"; pid=''; trap '[ -z "$pid" ] || kill "$pid" 2>/dev/null; rm -rf "$dir"' EXIT
fail() { echo "FAIL: $1" >&2; exit 1; }
command -v lockf >/dev/null || { echo "when-quiet: skipped, it needs macOS"; exit 0; }

mkdir "$dir/bin"
printf '#!/bin/sh\n/bin/ps -o args= -p "$(cat "%s/pid")" || true\n' "$dir" > "$dir/bin/ps"
printf '#!/bin/sh\ncase "$2" in hw.ncpu) echo 8;; *) echo "{ $(cat "%s/load") 1.00 1.00 }";; esac\n' "$dir" > "$dir/bin/sysctl"
chmod +x "$dir/bin/ps" "$dir/bin/sysctl"
export PATH="$dir/bin:$PATH" SUITE_LOCK="$dir/lock" WHEN_QUIET_TIMEOUT=1
unset SUITE_LOCK_HELD
echo 7.99 > "$dir/load"
quiet() { "$here/when-quiet.sh" "$@" 2>"$dir/err"; }
# Runs a process in the background as the only one `ps` shows.
show() { "$@" & pid=$!; echo "$pid" > "$dir/pid"; sleep 1; ps | grep -q "${want:?}" || fail "ps does not show $want"; }
hide() { kill "$pid"; wait "$pid" 2>/dev/null; pid=''; }

want='next build' show sh -c 'sleep 20; : npx vitest, next build'
out="$(quiet echo ran)" || fail "a shell that names a build held it up: $(cat "$dir/err")"
[ "$out" = ran ] || fail "output: $out"
hide
want=addon-vitest; show node -e 'setTimeout(() => {}, 20000)' node_modules/@storybook/addon-vitest/dist/node/vitest.js
quiet true || fail "an idle Storybook held it up: $(cat "$dir/err")"
quiet sh -c 'exit 7'; [ $? -eq 7 ] || fail "exit code lost"
echo 8.00 > "$dir/load"
quiet echo never; [ $? -eq 1 ] || fail "a busy machine should exit 1"
grep -q 'the load is 8.00 on 8 cores' "$dir/err" || fail "load reason: $(cat "$dir/err")"
echo 7.99 > "$dir/load"
hide

held_up() {
  out="$(quiet echo never)"; [ $? -eq 1 ] || fail "$want should exit 1"
  [ -z "$out" ] || fail "ran beside $want"
  grep -q "this still runs: .*$want" "$dir/err" || fail "$want reason: $(cat "$dir/err")"
  hide
}
want=vitest; show node -e 'setTimeout(() => {}, 20000)' vitest run; held_up
want='next build'; show node -e 'setTimeout(() => {}, 20000)' node_modules/.bin/next build; held_up
want=next-build; show node -e 'process.title = "next-build (v0)"; setTimeout(() => {}, 20000)'; held_up

# It waits, then runs, when the other one ends in time.
want=vitest; show node -e 'setTimeout(() => {}, 3000)' vitest run
[ "$(WHEN_QUIET_TIMEOUT=15 quiet echo ran)" = ran ] || fail "did not run once vitest ended: $(cat "$dir/err")"
wait "$pid"; pid=''

lockf -k "$dir/lock" sleep 4 & sleep 1
quiet echo never; [ $? -eq 1 ] || fail "a held lock should exit 1"
wait
"$here/when-quiet.sh" 2>/dev/null; [ $? -eq 2 ] || fail "no command should exit 2"
echo "when-quiet: ok"
