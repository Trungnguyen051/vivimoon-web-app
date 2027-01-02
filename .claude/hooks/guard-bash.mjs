// Claude Code PreToolUse hook on Bash: denies a recursive rm built from variables or globs,
// checkout/switch/reset/restore in the repo's main folder, stash calls that can grab
// another worktree's entry, gh editing or deleting "my last comment", graphify update in the main folder, a whole test suite, a wide unit run that does not wait for a quiet Mac,
// a push that skips the repo-wide guards, and a git grep that finds nothing on macOS. A command it cannot read passes.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const RM = 'A recursive rm with a variable or glob in its path is blocked: delete the named files one by one.';
const GIT = (sub) =>
  `git ${sub} in the repo's main folder is blocked: work in your own worktree, and read other branches with git show <branch>:<path>.`;
const STASH =
  'The stash is shared by every worktree: set work aside with a WIP commit, or git stash push -u -m <tag> and git stash apply <sha>.';

const LAST_COMMENT =
  'Sessions share one GitHub account, so your last comment may be another session\'s: change it by id, gh api -X PATCH repos/{owner}/{repo}/issues/comments/<id> -F body=@<file>.';

const GRAPHIFY =
  "graphify update in the repo's main folder is blocked: it rewrites tracked graphify-out/ files that cannot be restored there, and the next pull fails. Run it in your own worktree.";

const PUSH =
  'Push with scripts/push.sh <what git push takes>: it runs the repo-wide guards (tests/) first and pushes only when they pass.';

const GREP =
  'On macOS git grep -E finds nothing, without an error, for \\b, \\d, \\w and \\s: use -P in place of -E, or -w for a whole word.';

const SUITE =
  'The whole suites run in CI, not here (docs/agents/checks.md). Stories: npx vitest run --project storybook <file>.stories.tsx, each path written out (zsh keeps $S as one word), without --update (CI draws the baselines). Unit tests: scripts/when-quiet.sh npm test -- --changed origin/master, or npx vitest run --project unit <files>. Everything: scripts/ci-run.sh <pushed branch>.';

const CHANGED =
  'A unit run with --changed can pick a hundred files: it waits for a quiet Mac and takes the lock. Run it as scripts/when-quiet.sh npm test -- --changed origin/master. Runs of named files stay free.';

const WHEN_QUIET = 'scripts/when-quiet.sh';
const PREFIXES = new Set(['scripts/suite-lock.sh', './scripts/suite-lock.sh', WHEN_QUIET, `./${WHEN_QUIET}`, 'do', 'then', 'else', 'elif', 'if', 'while', 'until', '{', '!', 'time', 'sudo', 'command', 'exec', 'nohup', 'env']);
const SHELLS = new Set(['bash', 'sh', 'zsh']);

/**
 * Reads a command line into segments of words, with '(' and ')' marking subshells. Each word
 * keeps its unquoted value and whether the shell expands it (`$` or a backtick outside single
 * quotes) or globs it (an unquoted `*`, `?` or `[`). Heredoc bodies and comments are skipped.
 */
function segments(command) {
  const out = [];
  let words = [];
  let word = null;
  let heredocs = [];
  const add = (text, flags = {}) => {
    word ??= { value: '', expands: false, glob: false };
    word.value += text;
    word.expands ||= Boolean(flags.expands);
    word.glob ||= Boolean(flags.glob);
  };
  const endWord = () => {
    if (word) words.push(word);
    word = null;
  };
  const endSegment = (marker) => {
    endWord();
    if (words.length > 0) out.push(words);
    words = [];
    if (marker) out.push(marker);
  };
  for (let i = 0; i < command.length; i++) {
    const c = command[i];
    if (c === "'") {
      const close = command.indexOf("'", i + 1);
      if (close < 0) throw new Error('unbalanced quote');
      add(command.slice(i + 1, close));
      i = close;
    } else if (c === '"') {
      let j = i + 1;
      for (; j < command.length && command[j] !== '"'; j++) if (command[j] === '\\') j++;
      if (j >= command.length) throw new Error('unbalanced quote');
      const inner = command.slice(i + 1, j);
      add(inner, { expands: /[$`]/.test(inner) });
      i = j;
    } else if (c === '`') {
      const close = command.indexOf('`', i + 1);
      if (close < 0) throw new Error('unbalanced backtick');
      add(command.slice(i, close + 1), { expands: true });
      i = close;
    } else if (c === '$' && command[i + 1] === '(') {
      let depth = 0;
      let j = i + 1;
      for (; j < command.length; j++) {
        if (command[j] === '(') depth++;
        else if (command[j] === ')' && --depth === 0) break;
      }
      if (j >= command.length) throw new Error('unbalanced $(');
      add(command.slice(i, j + 1), { expands: true });
      i = j;
    } else if (c === '\\' && i + 1 < command.length) {
      add(command[i + 1]);
      i++;
    } else if (c === '<' && command.startsWith('<<', i) && !command.startsWith('<<<', i)) {
      endWord();
      const match = /^<<(-?)\s*(['"]?)([\w.-]+)\2/.exec(command.slice(i));
      if (!match) throw new Error('unreadable heredoc');
      heredocs.push({ strip: match[1] === '-', delimiter: match[3] });
      i += match[0].length - 1;
    } else if (c === '#' && !word) {
      while (i + 1 < command.length && command[i + 1] !== '\n') i++;
    } else if (c === '\n') {
      endSegment();
      for (const { strip, delimiter } of heredocs) {
        let line;
        do {
          const next = command.indexOf('\n', i + 1);
          line = command.slice(i + 1, next < 0 ? command.length : next);
          i = next < 0 ? command.length : next;
        } while (i < command.length && (strip ? line.replace(/^\t+/, '') : line) !== delimiter);
      }
      heredocs = [];
    } else if (/\s/.test(c)) {
      endWord();
    } else if (c === '&' && (command[i - 1] === '>' || command[i + 1] === '>')) {
      add(c);
    } else if (';&|'.includes(c)) {
      endSegment();
    } else if (c === '(' || c === ')') {
      endSegment(c);
    } else {
      add(c, { expands: c === '$', glob: '*?['.includes(c) });
    }
  }
  endSegment();
  return out;
}

/** The folder a path names, or null when it depends on the shell's state. */
function resolveDir(from, word) {
  if (word.expands || word.value === '-') return null;
  const target = word.value.replace(/^~(?=$|\/)/, homedir());
  if (path.isAbsolute(target)) return path.resolve(target);
  return from === null ? null : path.resolve(from, target);
}

export function gitIsMainFolder(dir) {
  try {
    const [gitDir, commonDir] = execFileSync(
      'git',
      ['-C', dir, 'rev-parse', '--path-format=absolute', '--git-dir', '--git-common-dir'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim().split('\n');
    return gitDir === commonDir;
  } catch {
    return false;
  }
}

/** False outside this repo and on a branch older than the script, where a plain push is all there is. */
export function hasPushScript(dir) {
  try {
    const top = execFileSync('git', ['-C', dir, 'rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return existsSync(path.join(top, 'scripts/push.sh'));
  } catch {
    return false;
  }
}

function checkPush(rest) {
  // Nothing of ours goes up with these.
  const sendsNoCode = rest.some((a) => ['--delete', '-d', '--dry-run', '-n', '--help'].includes(a) || a.startsWith(':'));
  return sendsNoCode ? null : PUSH;
}

function checkGrep(rest) {
  const extended = rest.some((a) => a === '--extended-regexp' || /^-[a-zA-Z]*E/.test(a));
  return extended && rest.some((a) => /\\[bBdDwWsS]/.test(a)) ? GREP : null;
}

function checkRm(args) {
  const end = args.findIndex((w) => w.value === '--');
  const options = (end < 0 ? args : args.slice(0, end)).filter((w) => w.value.startsWith('-'));
  const recursive = options.some((w) => w.value === '--recursive' || /^-[a-zA-Z]*[rR]/.test(w.value));
  const paths = args.filter((w, i) => (end >= 0 && i > end) || (!w.value.startsWith('-') && w.value !== '--'));
  return recursive && paths.some((w) => w.expands || w.glob) ? RM : null;
}

function checkGit(args, cwd, isMainFolder, hasPush) {
  let dir = cwd;
  let i = 0;
  for (; i < args.length && args[i].value.startsWith('-'); i++) {
    const option = args[i].value;
    if (option === '-C' || option === '--work-tree') dir = args[i + 1] ? resolveDir(dir, args[++i]) : dir;
    else if (option.startsWith('--work-tree=')) dir = resolveDir(dir, { ...args[i], value: option.slice(12) });
    else if (option === '-c' || option === '--git-dir') i++;
  }
  const sub = args[i]?.value;
  const rest = args.slice(i + 1).map((w) => w.value);
  if (['checkout', 'switch', 'reset', 'restore'].includes(sub)) {
    return dir !== null && isMainFolder(dir) ? GIT(sub) : null;
  }
  if (sub === 'push') return dir !== null && hasPush(dir) ? checkPush(rest) : null;
  if (sub === 'grep') return checkGrep(rest);
  if (sub !== 'stash') return null;
  const action = rest[0];
  if (action === undefined || action === 'pop') return STASH;
  if (action === 'save') return rest.slice(1).some((a) => !a.startsWith('-')) ? null : STASH;
  if (action !== 'push' && !action.startsWith('-')) return null;
  const named = rest.some((a) => a === '--message' || a.startsWith('--message=') || /^-[a-zA-Z]*m/.test(a));
  return named ? null : STASH;
}

function checkGh(args) {
  const values = args.map((w) => w.value);
  return values.includes('comment') && values.some((v) => v === '--edit-last' || v === '--delete-last') ? LAST_COMMENT : null;
}

function checkGraphify(args, cwd, isMainFolder) {
  if (args[0]?.value !== 'update') return null;
  const target = args.slice(1).find((w) => !w.value.startsWith('-'));
  const dir = target ? resolveDir(cwd, target) : cwd;
  return dir !== null && isMainFolder(dir) ? GRAPHIFY : null;
}

// Vitest options whose value is the next word; that word is no file filter.
const VALUE_OPTIONS = new Set(['--project', '--config', '-c', '--root', '-r', '--dir', '--outputFile', '--reporter', '--testNamePattern', '-t', '--exclude', '--bail', '--retry', '--maxWorkers', '--pool', '--environment', '--testTimeout']);

/** Vitest's own arguments: denied when they redraw stories, or do not say which part of a suite to run, or start a wide unit run outside when-quiet.sh. */
function checkVitest(args, waitsForQuiet) {
  const has = (option) => args.some((w) => w.value === option || w.value.startsWith(`${option}=`));
  const project = (name) => args.some((w, i) => w.value === `--project=${name}` || (w.value === name && args[i - 1]?.value === '--project'));
  const filters = args.filter((w, i) => !w.value.startsWith('-') && !VALUE_OPTIONS.has(args[i - 1]?.value) && !['run', 'watch', 'dev'].includes(w.value));
  const story = filters.some((w) => w.value.includes('.stories.') && !w.expands && !w.value.includes('*'));
  if ((project('storybook') || story) && (has('-u') || has('--update'))) return SUITE;
  // `--shard` is how CI asks for its batches.
  if (has('--shard') || has('--version') || has('--help')) return null;
  // Names the files and runs none.
  if (args[0]?.value === 'list' && has('--filesOnly')) return null;
  if (project('storybook')) return story ? null : SUITE;
  if (project('unit')) {
    if (has('--changed')) return waitsForQuiet ? null : CHANGED;
    return filters.length > 0 ? null : SUITE;
  }
  // With no project named, a folder, a word, `related` and `--changed` pick stories too: only a file is narrow.
  return story || filters.some((w) => w.value.includes('.test.')) ? null : SUITE;
}

/** The words a command gets: its redirections (`> out.txt`, `2>&1`) left out. */
const withoutRedirects = (args) =>
  args.filter((w, i) => !/^(\d*|&)[<>]/.test(w.value) && !/^(\d*|&)(<|>>?)$/.test(args[i - 1]?.value ?? ''));

// What each npm script already says to Vitest (package.json).
const UNIT = [{ value: '--project=unit' }];
const TEST_SCRIPTS = { t: UNIT, test: UNIT, 'test:watch': UNIT, 'test:full': [], 'test:visual': [{ value: '--project=storybook' }] };

function checkNpm(words, waitsForQuiet) {
  // Up to `--`, the folder npm is told to run in is no script and no test file.
  const end = words.findIndex((w) => w.value === '--');
  const args = words.filter((w, i) => (end >= 0 && i > end) || !['--prefix', '-C'].includes(words[i - 1]?.value));
  let i = args.findIndex((w) => !w.value.startsWith('-'));
  if (['run', 'run-script'].includes(args[i]?.value)) i = args.findIndex((w, j) => j > i && !w.value.startsWith('-'));
  const script = args[i]?.value;
  if (!Object.hasOwn(TEST_SCRIPTS, script)) return null;
  // npm keeps the options before `--` for itself.
  const rest = args.slice(i + 1);
  const dashes = rest.findIndex((w) => w.value === '--');
  const passed = rest.filter((w, j) => j !== dashes && ((dashes >= 0 && j > dashes) || !w.value.startsWith('-')));
  return checkVitest([...TEST_SCRIPTS[script], ...passed], waitsForQuiet);
}

function checkNpx(args, waitsForQuiet) {
  const i = args.findIndex((w) => !w.value.startsWith('-'));
  return args[i]?.value === 'vitest' ? checkVitest(args.slice(i + 1), waitsForQuiet) : null;
}

/** The reason to deny `command` run from `cwd`, or null to let it through. `waitsForQuiet`: it was started through when-quiet.sh. */
export function denial(command, cwd, isMainFolder = gitIsMainFolder, waitsForQuiet = false, hasPush = hasPushScript) {
  try {
    let dir = cwd ?? null;
    const outer = [];
    for (const item of segments(command)) {
      if (item === '(') outer.push(dir);
      else if (item === ')') dir = outer.length > 0 ? outer.pop() : dir;
      if (typeof item === 'string') continue;
      let start = 0;
      while (start < item.length && (PREFIXES.has(item[start].value) || /^[A-Za-z_]\w*=/.test(item[start].value))) start++;
      const waits = waitsForQuiet || item.slice(0, start).some((w) => w.value.endsWith(WHEN_QUIET));
      const [first, ...args] = item.slice(start);
      if (!first) continue;
      const name = path.basename(first.value);
      if (name === 'cd' || name === 'pushd') {
        const target = args.find((w) => !/^-./.test(w.value));
        dir = target ? resolveDir(dir, target) : homedir();
        continue;
      }
      const inner = SHELLS.has(name) && args[0]?.value === '-c' && args[1] ? denial(args[1].value, dir, isMainFolder, waits, hasPush) : null;
      const checks = {
        rm: () => checkRm(args),
        git: () => checkGit(args, dir, isMainFolder, hasPush),
        gh: () => checkGh(args),
        graphify: () => checkGraphify(args, dir, isMainFolder),
        vitest: () => checkVitest(withoutRedirects(args), waits),
        npx: () => checkNpx(withoutRedirects(args), waits),
        npm: () => checkNpm(withoutRedirects(args), waits),
      };
      const reason = inner ?? (Object.hasOwn(checks, name) ? checks[name]() : null);
      if (reason) return reason;
    }
    return null;
  } catch {
    return null;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const input = JSON.parse(readFileSync(0, 'utf8'));
    const reason = denial(input.tool_input?.command ?? '', input.cwd);
    if (reason) {
      process.stdout.write(
        JSON.stringify({
          hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason },
        }),
      );
    }
  } catch {
    // Unreadable input: let the command through.
  }
}
