#!/usr/bin/env bash
# Self-check of what ci-run.sh says about a red run, with a stand-in `git` and `gh` that answer from the variables below.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
bin=$(mktemp -d)
printf '#!/usr/bin/env bash\necho "abc123 refs/heads/b" | tr " " "\\t"\n' > "$bin/git"
cat > "$bin/gh" <<'STUB'
#!/usr/bin/env bash
case "$*" in
  "pr list"*) echo 1 ;;
  "run list"*) echo 77 ;;
  "run watch"*) ;;
  *--log-failed*) printf '%b' "$LOG" ;;
  *"--json jobs"*) printf '%b' "$JOBS" ;;
  *"--json url,conclusion"*) printf 'run https://x/77\nconclusion %s\n' "$CONCLUSION" ;;
  *"--json conclusion"*) echo "$CONCLUSION" ;;
esac
STUB
chmod +x "$bin/git" "$bin/gh"

# expect <name> <exit code> <last line starts with>, for the CONCLUSION, JOBS and LOG set before it
expect() {
  local code=0 out
  out=$(PATH="$bin:$PATH" CONCLUSION=$CONCLUSION JOBS=$JOBS LOG=$LOG "$here/ci-run.sh" b) || code=$?
  [ "$code" = "$2" ] && [[ $(head -1 <<< "$out") = "HEAD abc123" ]] && [[ $(tail -1 <<< "$out") = "$3"* ]] || { echo "FAIL: $1 (exit $code)"; echo "$out"; exit 1; }
}
new='pictures (1)\tStories\t2026-12-22T22:27:54.36Z FAIL  a.stories.tsx > A\npictures (1)\tStories\t2026-12-22T22:27:54.36Z No existing reference screenshot found.\n'
changed='pictures (2)\tStories\t2026-12-22T22:27:54.36Z FAIL  b.stories.tsx > B\npictures (2)\tStories\t2026-12-22T22:27:54.36Z Screenshot does not match the stored reference.\npictures (2)\tStories\tScreenshot does not match the stored reference.\n'
play='pictures (2)\tStories\t2026-12-22T22:27:54.36Z FAIL  b.stories.tsx > C\npictures (2)\tStories\t2026-12-22T22:27:54.36Z AssertionError: expected 1 to be 2\n'

CONCLUSION=success JOBS= LOG=
expect "a green run ends on its result" 0 "conclusion success"
CONCLUSION=failure JOBS='pictures (1)\npictures (2)\n' LOG=$new$changed
expect "new and changed pictures only" 1 "Only new or changed pictures. Next: scripts/accept-pictures.sh 77"
LOG=$new$changed$play
expect "a play function failed beside the pictures" 1 "Not only pictures"
LOG=$new
expect "a pictures job that failed before its stories ran" 1 "Not only pictures"
JOBS='pictures (1)\nstatic\n'
expect "typecheck failed beside the pictures" 1 "Not only pictures"
echo "ci-run OK"
