// Claude Code PreToolUse hook on Bash: denies a recursive rm built from variables or globs,
// checkout/switch/reset/restore in the repo's main folder, and stash calls that can grab
// another worktree's entry. A command it cannot read passes.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const RM = 'A recursive rm with a variable or glob in its path is blocked: delete the named files one by one.';
const GIT = (sub) =>
  `git ${sub} in the repo's main folder is blocked: work in your own worktree, and read other branches with git show <branch>:<path>.`;
const STASH =
  'The stash is shared by every worktree: set work aside with a WIP commit, or git stash push -u -m <tag> and git stash apply <sha>.';

const PREFIXES = new Set(['do', 'then', 'else', 'elif', 'if', 'while', 'until', '{', '!', 'time', 'sudo', 'command', 'exec', 'nohup']);
const DYNAMIC = /[$`]/;

/** Splits a command line into segments of words; each word keeps its raw text and its unquoted value. */
function segments(command) {
  const out = [[]];
  let raw = '';
  let value = '';
  let inWord = false;
  const endWord = () => {
    if (inWord) out[out.length - 1].push({ raw, value });
    raw = value = '';
    inWord = false;
  };
  for (let i = 0; i < command.length; i++) {
    const c = command[i];
    if (c === "'" || c === '"') {
      const close = command.indexOf(c, i + 1);
      if (close < 0) throw new Error('unbalanced quote');
      raw += command.slice(i, close + 1);
      value += command.slice(i + 1, close);
      inWord = true;
      i = close;
    } else if (c === '`') {
      const close = command.indexOf('`', i + 1);
      if (close < 0) throw new Error('unbalanced backtick');
      raw += command.slice(i, close + 1);
      value += command.slice(i, close + 1);
      inWord = true;
      i = close;
    } else if (c === '$' && command[i + 1] === '(') {
      let depth = 0;
      let j = i + 1;
      for (; j < command.length; j++) {
        if (command[j] === '(') depth++;
        else if (command[j] === ')' && --depth === 0) break;
      }
      if (j >= command.length) throw new Error('unbalanced $(');
      raw += command.slice(i, j + 1);
      value += command.slice(i, j + 1);
      inWord = true;
      i = j;
    } else if (c === '\\' && i + 1 < command.length) {
      raw += c + command[i + 1];
      value += command[i + 1];
      inWord = true;
      i++;
    } else if (/\s/.test(c) && c !== '\n') {
      endWord();
    } else if (';&|\n()'.includes(c)) {
      endWord();
      out.push([]);
    } else {
      raw += c;
      value += c;
      inWord = true;
    }
  }
  endWord();
  return out.filter((words) => words.length > 0);
}

/** The folder a path names, or null when it depends on the shell's state. */
function resolveDir(from, word) {
  if (DYNAMIC.test(word.raw) || word.value === '-') return null;
  const target = word.value.replace(/^~(?=$|\/)/, homedir());
  if (path.isAbsolute(target)) return path.resolve(target);
  return from === null ? null : path.resolve(from, target);
}

function gitIsMainFolder(dir) {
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

function checkRm(args) {
  const end = args.findIndex((w) => w.value === '--');
  const options = (end < 0 ? args : args.slice(0, end)).filter((w) => w.value.startsWith('-'));
  const recursive = options.some((w) => w.value === '--recursive' || /^-[a-zA-Z]*[rR]/.test(w.value));
  const paths = args.filter((w, i) => (end >= 0 && i > end) || (!w.value.startsWith('-') && w.value !== '--'));
  return recursive && paths.some((w) => /[$`*?[]/.test(w.raw)) ? RM : null;
}

function checkGit(args, cwd, isMainFolder) {
  let dir = cwd;
  let i = 0;
  for (; i < args.length && args[i].value.startsWith('-'); i++) {
    if (args[i].value === '-C') dir = args[i + 1] ? resolveDir(dir, args[++i]) : dir;
    else if (args[i].value === '-c') i++;
  }
  const sub = args[i]?.value;
  const rest = args.slice(i + 1).map((w) => w.value);
  if (['checkout', 'switch', 'reset', 'restore'].includes(sub)) {
    return dir !== null && isMainFolder(dir) ? GIT(sub) : null;
  }
  if (sub !== 'stash') return null;
  const action = rest[0];
  if (action === undefined || action === 'pop') return STASH;
  if (action !== 'push' && !action.startsWith('-')) return null;
  const named = rest.some((a) => a === '-m' || a === '--message' || a.startsWith('--message=') || /^-m./.test(a));
  return named ? null : STASH;
}

/** The reason to deny `command` run from `cwd`, or null to let it through. */
export function denial(command, cwd, isMainFolder = gitIsMainFolder) {
  try {
    let dir = cwd ?? null;
    for (const words of segments(command)) {
      let start = 0;
      while (start < words.length && (PREFIXES.has(words[start].value) || /^[A-Za-z_]\w*=/.test(words[start].raw))) start++;
      const [name, ...args] = words.slice(start);
      if (!name) continue;
      if (name.value === 'cd') {
        dir = args[0] ? resolveDir(dir, args[0]) : homedir();
        continue;
      }
      const reason =
        name.value === 'rm' ? checkRm(args) : name.value === 'git' ? checkGit(args, dir, isMainFolder) : null;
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
