import { describe, it, expect } from 'vitest';
import { denial } from '../.claude/hooks/guard-bash.mjs';

// The main folder is /repo; /repo/.claude/worktrees/w is a linked worktree.
const isMainFolder = (dir: string) => dir === '/repo';
const check = (command: string, cwd = '/repo/.claude/worktrees/w') => denial(command, cwd, isMainFolder);

describe('guard-bash: recursive rm', () => {
  it.each([
    'rm -rf $E/$2',
    'rm -r "$DIR"',
    'rm -fr build/*',
    'rm -R out/`date`',
    'rm --recursive tmp?',
    'cd /tmp && rm -rf ./a ${X}',
    'for d in a b; do rm -rf $d; done',
  ])('denies %s', (command) => {
    expect(check(command)).toMatch(/named files/);
  });

  it.each(['rm -rf build/out', 'rm $FILE', 'rm *.log', 'rm -f "$A"', 'echo rm -rf $X'])('passes %s', (command) => {
    expect(check(command)).toBeNull();
  });
});

describe('guard-bash: git in the main folder', () => {
  it.each([
    ['git checkout master', '/repo'],
    ['git switch -c x', '/repo'],
    ['git reset --hard', '/repo'],
    ['git restore .', '/repo'],
    ['cd /repo && git checkout -- a.ts', '/tmp'],
    ['cd .. && git reset --hard', '/repo/sub'],
    ['git -C /repo switch master', '/tmp'],
    ['git -c core.x=1 -C /repo checkout master', '/tmp'],
  ])('denies %s from %s', (command, cwd) => {
    expect(check(command, cwd)).toMatch(/git show/);
  });

  it.each([
    ['git checkout master', '/repo/.claude/worktrees/w'],
    ['cd /repo/.claude/worktrees/w && git reset --hard', '/repo'],
    ['git -C /repo/.claude/worktrees/w restore .', '/repo'],
    ['git status && git log', '/repo'],
    ['git show master:a.ts', '/repo'],
    ['cd $W && git checkout x', '/repo/.claude/worktrees/w'],
  ])('passes %s from %s', (command, cwd) => {
    expect(check(command, cwd)).toBeNull();
  });
});

describe('guard-bash: stash', () => {
  it.each(['git stash', 'git stash push', 'git stash -u', 'git stash pop', 'git stash pop stash@{0}', 'git stash push -u'])(
    'denies %s',
    (command) => {
      expect(check(command)).toMatch(/git stash apply <sha>/);
    },
  );

  it.each([
    'git stash push -u -m wip-42',
    'git stash push --message=wip-42',
    'git stash -m "wip 42"',
    'git stash list',
    'git stash apply 1a2b3c',
    'git stash drop stash@{1}',
  ])('passes %s', (command) => {
    expect(check(command)).toBeNull();
  });
});

describe('guard-bash: anything it cannot read passes', () => {
  it.each(['rm -rf "$X', "git stash 'pop", ''])('passes %s', (command) => {
    expect(check(command)).toBeNull();
  });
});
