import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import * as hook from '../.claude/hooks/guard-bash.mjs';

const { denial } = hook;

// The main folder is /repo; /repo/.claude/worktrees/w is a linked worktree.
const isMainFolder = (dir: string) => dir === '/repo';
const check = (command: string, cwd = '/repo/.claude/worktrees/w') => denial(command, cwd, isMainFolder, false, (dir: string) => dir.startsWith('/repo'));

describe('guard-bash: recursive rm', () => {
  it.each([
    'rm -rf $E/$2',
    'rm -r "$DIR"',
    'rm -fr build/*',
    'rm -R out/`date`',
    'rm --recursive tmp?',
    'cd /tmp && rm -rf ./a ${X}',
    'for d in a b; do rm -rf $d; done',
    '/bin/rm -rf $X',
    'env FOO=1 rm -rf $X',
    'bash -c "rm -rf $E/"',
    'rm -rf "$E"/x',
  ])('denies %s', (command) => {
    expect(check(command)).toMatch(/named files/);
  });

  it.each([
    'rm -rf build/out',
    'rm $FILE',
    'rm *.log',
    'rm -f "$A"',
    'echo rm -rf $X',
    "rm -rf 'a$b' 'build/*'",
    'rm -rf build # $X',
    "git commit -F - <<'EOF'\nrm -rf $X\ngit stash pop\nEOF",
    'cat > f <<-EOF\n\tgit stash\n\tEOF\necho done',
  ])('passes %s', (command) => {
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
    ['/usr/bin/git checkout master', '/repo'],
    ['pushd /repo && git checkout x', '/tmp'],
    ['cd -P /repo && git checkout x', '/tmp'],
    ['git --work-tree=/repo checkout x', '/tmp'],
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
    ['(cd /repo && git status); git checkout x', '/repo/.claude/worktrees/w'],
  ])('passes %s from %s', (command, cwd) => {
    expect(check(command, cwd)).toBeNull();
  });
});

describe('guard-bash: stash', () => {
  it.each(['git stash', 'git stash push', 'git stash -u', 'git stash pop', 'git stash pop stash@{0}', 'git stash push -u', 'git stash save'])(
    'denies %s',
    (command) => {
      expect(check(command)).toMatch(/git stash apply <sha>/);
    },
  );

  it.each([
    'git stash push -u -m wip-42',
    'git stash push --message=wip-42',
    'git stash push -um wip-42',
    'git stash save wip-42',
    'git stash -m "wip 42"',
    'git stash list',
    'git stash apply 1a2b3c',
    'git stash drop stash@{1}',
  ])('passes %s', (command) => {
    expect(check(command)).toBeNull();
  });
});

describe('guard-bash: a shared account has no "my last comment"', () => {
  it.each(['gh issue comment 425 --edit-last -F progress.md', 'cd x && gh pr comment 442 --delete-last --yes'])('denies %s', (command) => {
    expect(check(command)).toMatch(/issues\/comments\/<id>/);
  });

  it.each(['gh issue comment 425 -b done', 'gh api -X PATCH repos/o/r/issues/comments/1 -F body=@progress.md'])('passes %s', (command) => {
    expect(check(command)).toBeNull();
  });
});

describe('guard-bash: graphify update stays out of the main folder', () => {
  it.each(['graphify update .', 'git pull && graphify update', 'graphify update /repo'])('denies %s there', (command) => {
    expect(check(command, '/repo')).toMatch(/your own worktree/);
  });

  it.each(['graphify update .', 'cd /repo/.claude/worktrees/w && graphify update'])('passes %s', (command) => {
    expect(check(command)).toBeNull();
  });

  it('passes a read in the main folder', () => {
    expect(check('graphify query "where is the cart"', '/repo')).toBeNull();
  });
});

describe('guard-bash: the whole suites are CI’s', () => {
  it.each([
    'npx vitest run --project storybook --update $S',
    'npx vitest run --project storybook $S',
    'npx vitest run --project=storybook',
    'npx vitest run --project storybook components/kit/*.stories.tsx',
    'npx vitest run --project storybook components/kit/chip.stories.tsx -u',
    'npx vitest run components/kit/chip.stories.tsx --update',
    'npx vitest run',
    'npx vitest run --project unit > out.txt 2>&1',
    'node_modules/.bin/vitest run --reporter dot',
    'npx vitest run --project storybook --exclude a.stories.tsx',
    'npx vitest run --reporter=json --outputFile out.json',
    'npx vitest run --config vitest.config.mts',
    'npx vitest --project unit run',
    'npm test -- -t "cart/total"',
    // No project named: these pick stories too.
    'npx vitest run components',
    'npx vitest run components/kit -u',
    'npx vitest run --changed --update',
    'npx vitest related lib/utils/format.ts',
    'npm run test:full -- --changed',
    'npm test',
    'cd x && npm test 2>&1 | tail -20',
    'npm test > out.txt',
    'npm test -- --reporter=dot',
    // npm keeps `--changed` for itself here, so every test runs.
    'npm test --changed',
    'npm run test',
    'npm run test:visual',
    'npm run test:visual -- --update',
    'npm run -s test:full',
    'npm --prefix /repo/.claude/worktrees/w test',
    'npm test --prefix /repo/.claude/worktrees/w',
    'SUITE_LOCK=/x scripts/suite-lock.sh npm run test:visual',
    'scripts/when-quiet.sh npm run test:visual',
  ])('denies %s', (command) => {
    expect(check(command)).toMatch(/--project storybook <file>\.stories\.tsx/);
  });

  it.each([
    'npx vitest run --project storybook components/kit/chip.stories.tsx',
    "npx vitest run --project storybook 'app/[locale]/about/about.stories.tsx' > out.txt 2>&1",
    'npx vitest run --project unit tests',
    'npx vitest run tests/guard-bash.test.ts -u',
    'npx vitest related --project unit lib/utils/format.ts',
    'npx vitest run --project unit --reporter dot components/kit',
    'npx vitest --version',
    'npm test -- cart',
    'npm --prefix /repo/.claude/worktrees/w test -- cart',
    'npm --prefix /repo/.claude/worktrees/w run build',
    'npm test tests/motion.test.ts',
    'npm run test:contract',
    'npm run typecheck && npm run lint',
    'npx storybook tools test run',
    'npx storybook tools test run --changed',
    'grep vitest package.json',
    // What CI runs (ci.yml), and the script that takes its pictures.
    'npm test -- --shard=1/3',
    'npm run test:visual -- --shard=1/4',
    'scripts/accept-pictures.sh 77',
    'scripts/ci-run.sh chore/x',
  ])('passes %s', (command) => {
    expect(check(command)).toBeNull();
  });
});

describe('guard-bash: a unit run with --changed waits for a quiet Mac', () => {
  it.each([
    'npm test -- --changed origin/master',
    'npm test -- --changed=origin/master > out.txt 2>&1',
    'cd x && npm run test -- --changed',
    'npx vitest run --project unit --changed origin/master',
    'SUITE_LOCK=/x scripts/suite-lock.sh npm test -- --changed origin/master',
    './scripts/suite-lock.sh npm test -- --changed origin/master',
    "bash -c 'npm test -- --changed origin/master'",
    'npm --prefix /repo/.claude/worktrees/w test -- --changed origin/master',
    'npm -C /repo/.claude/worktrees/w run test -- --changed',
    'scripts/when-quiet.sh npm run build && npm test -- --changed origin/master',
  ])('denies %s', (command) => {
    expect(check(command)).toContain('scripts/when-quiet.sh npm test -- --changed origin/master');
  });

  it.each([
    'scripts/when-quiet.sh npm test -- --changed origin/master',
    'WHEN_QUIET_TIMEOUT=2400 ./scripts/when-quiet.sh npx vitest run --project unit --changed origin/master > out.txt',
    "scripts/when-quiet.sh sh -c 'npm run build && npm test -- --changed origin/master'",
    'npx vitest run --project unit tests/guard-bash.test.ts',
    // Counts the files and runs none.
    'npx vitest list --project unit --filesOnly --changed origin/master | wc -l',
  ])('passes %s', (command) => {
    expect(check(command)).toBeNull();
  });
});

describe('guard-bash: a push runs the repo-wide guards first', () => {
  it.each(['git push', 'git push -q -u origin x 2>&1 | tail -1', 'git commit -m x && git push', 'git -C /repo/.claude/worktrees/w push', 'bash -c "git push"'])('denies %s', (command) => {
    expect(check(command)).toContain('scripts/push.sh');
  });

  it.each(['scripts/push.sh -u origin x', 'git push origin --delete x', 'git push origin :x', 'git push --dry-run', 'cd /other && git push', 'git stash list'])('passes %s', (command) => {
    expect(check(command)).toBeNull();
  });
});

describe('guard-bash: a git grep that finds nothing on macOS', () => {
  it.each(["git grep -E '\\blg:h-14\\b'", 'git grep -nE "h-\\d+" -- app', "git grep --extended-regexp 'a\\sb'"])('denies %s', (command) => {
    expect(check(command)).toContain('use -P');
  });

  it.each(["git grep -P '\\blg:h-14\\b'", "git grep -nE 'a|b'", 'git grep -w lg:h-14', "git grep '\\bword'", "grep -E '\\bword' f"])('passes %s', (command) => {
    expect(check(command)).toBeNull();
  });
});

describe('guard-bash: anything it cannot read passes', () => {
  it.each(['rm -rf "$X', "git stash 'pop", ''])('passes %s', (command) => {
    expect(check(command)).toBeNull();
  });
});

describe('guard-bash: the main folder is the one whose git dir is the common dir', () => {
  it('tells a main folder from a linked worktree', () => {
    const repo = realpathSync(mkdtempSync(path.join(tmpdir(), 'guard-bash-')));
    const git = (...args: string[]) => execFileSync('git', ['-C', repo, ...args], { stdio: 'ignore' });
    git('init', '-q');
    git('-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', 'commit', '-q', '--allow-empty', '-m', 'root');
    git('worktree', 'add', '-q', path.join(repo, 'wt'));
    expect(hook.gitIsMainFolder(repo)).toBe(true);
    expect(hook.gitIsMainFolder(path.join(repo, 'wt'))).toBe(false);
    expect(hook.gitIsMainFolder(tmpdir())).toBe(false);
    rmSync(repo, { recursive: true, force: true });
  });
});
