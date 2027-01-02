#!/usr/bin/env bash
# Self-check of what ci-run.sh says about a red run, with a stand-in `git` and `gh` that answer from the variables below.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
bin=$(mktemp -d)
cat > "$bin/git" <<'STUB'
#!/usr/bin/env bash
printf '%s\trefs/heads/b\n' "$(cat "$(dirname "$0")/sha")"
STUB
cat > "$bin/gh" <<'STUB'
#!/usr/bin/env bash
# DROPS: how many watches end while the run is still going. Until it is over it has no conclusion.
over() { [ "$(wc -l < "$(dirname "$0")/watches")" -gt "$DROPS" ]; }
over || CONCLUSION=
# TWIN: the result of a second run of the same commit, 78, which is listed once the first one has been watched.
[ "$3" != 78 ] || CONCLUSION=$TWIN
case "$*" in
  "pr list"*) echo 1 ;;
  "run list"*) if [ -n "$TWIN" ] && [ -s "$(dirname "$0")/watches" ]; then echo 78; else echo 77; fi ;;
  # PUSHED: a push while the run is watched moves the branch.
  "run watch"*)
    echo watched >> "$(dirname "$0")/watches"
    over || exit 1
    [ -z "$PUSHED" ] || echo "$PUSHED" > "$(dirname "$0")/sha" ;;
  *"--json status"*) if over; then echo completed; else echo in_progress; fi ;;
  *--log-failed*) printf '%b' "$LOG" ;;
  *"--json jobs"*) printf '%b' "$JOBS" ;;
  *"--json url,conclusion"*) printf 'run https://x/77\nconclusion %s\n' "$CONCLUSION" ;;
  *"--json conclusion"*) echo "$CONCLUSION" ;;
esac
STUB
chmod +x "$bin/git" "$bin/gh"

# expect <name> <exit code> <last line starts with>, for the CONCLUSION, JOBS, LOG, PUSHED and DROPS set before it
expect() {
  local code=0
  echo abc123 > "$bin/sha"
  : > "$bin/watches"
  out=$(PATH="$bin:$PATH" CI_RUN_PAUSE=0 TWIN=${TWIN:-} DROPS=$DROPS PUSHED=$PUSHED CONCLUSION=$CONCLUSION JOBS=$JOBS LOG=$LOG "$here/ci-run.sh" b) || code=$?
  [ "$code" = "$2" ] && [[ $(head -1 <<< "$out") = "HEAD abc123" ]] && [[ $(tail -1 <<< "$out") = "$3"* ]] || { echo "FAIL: $1 (exit $code)"; echo "$out"; exit 1; }
}
new='pictures (1)\tStories\t2026-12-22T22:27:54.36Z FAIL  a.stories.tsx > A\npictures (1)\tStories\t2026-12-22T22:27:54.36Z No existing reference screenshot found.\n'
changed='pictures (2)\tStories\t2026-12-22T22:27:54.36Z FAIL  b.stories.tsx > B\npictures (2)\tStories\t2026-12-22T22:27:54.36Z Screenshot does not match the stored reference.\npictures (2)\tStories\tScreenshot does not match the stored reference.\n'
play='pictures (2)\tStories\t2026-12-22T22:27:54.36Z ^[[41m FAIL ^[[49m b.stories.tsx^[[2m > ^[[22mC\npictures (2)\tStories\t2026-12-22T22:27:54.36Z AssertionError: expected 1 to be 2\n'

CONCLUSION=success JOBS= LOG= PUSHED= DROPS=0
expect "a green run ends on its result" 0 "conclusion success"
DROPS=1
expect "the watch drops once, the run then passes" 0 "conclusion success"
DROPS=0
CONCLUSION=failure JOBS='pictures (1)\npictures (2)\n' LOG=$new$changed
expect "new and changed pictures only" 1 "Only new or changed pictures. Next: scripts/accept-pictures.sh 77"
[ "$(grep '^picture' <<< "$out")" = $'picture  a.stories.tsx > A\npicture  b.stories.tsx > B' ] || { echo "FAIL: names a few failed pictures"; echo "$out"; exit 1; }
many=; for i in $(seq 11); do many+=${new//> A/> A$i}; done
JOBS='pictures (1)\n' LOG=$many
expect "many changed pictures" 1 "Only new or changed pictures"
! grep -q '^picture' <<< "$out" || { echo "FAIL: many pictures are not named"; echo "$out"; exit 1; }
JOBS='pictures (1)\npictures (2)\n'
LOG=$new$changed$play
expect "a play function failed beside the pictures" 1 "Not only pictures"
[ "$(grep '^  ' <<< "$out")" = "  b.stories.tsx > C" ] || { echo "FAIL: names the one story that failed for another reason"; echo "$out"; exit 1; }
LOG=$new
expect "a pictures job that failed before its stories ran" 1 "Not only pictures"
JOBS='pictures (1)\nstatic\n'
expect "typecheck failed beside the pictures" 1 "Not only pictures"
CONCLUSION=cancelled JOBS='pictures (1)\npictures (4)\n' LOG=$new PUSHED=def456
expect "a run cancelled by a newer push" 1 "Replaced by a newer push (def456)"
! grep -q '^failed' <<< "$out" || { echo "FAIL: a replaced run lists no failed jobs"; echo "$out"; exit 1; }
PUSHED=
expect "a run cancelled by hand" 1 "Cancelled, with no newer push"
TWIN=success
expect "GitHub started two runs for one push and cancelled the first" 0 "conclusion success"
TWIN=cancelled
expect "both runs of one commit cancelled" 1 "Cancelled, with no newer push"
TWIN=
DROPS=99 code=0
: > "$bin/watches"
out=$(PATH="$bin:$PATH" CI_RUN_PAUSE=0 DROPS=$DROPS PUSHED= "$here/ci-run.sh" b 2>&1) || code=$?
[ "$code" = 2 ] && [[ $out = "ci-run: no verdict, run 77 is not over yet (status in_progress)"* ]] || { echo "FAIL: a run that never ends is no verdict (exit $code)"; echo "$out"; exit 1; }
echo "ci-run OK"
