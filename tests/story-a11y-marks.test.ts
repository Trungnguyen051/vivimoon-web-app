import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sourceFiles, isStory, withoutComments } from './source-files';

/**
 * `a11y: { test: 'todo' }` turns every accessibility finding of a story into a warning, not only the contrast one it
 * was written for: 148 such marks hid the rest (#530). A story switches off the one rule by name instead.
 */
describe('story accessibility marks', () => {
  it('no story file marks its accessibility check `todo`', () => {
    const offenders = sourceFiles().filter((path) => isStory(path) && /(['"`])todo\1/.test(withoutComments(readFileSync(path, 'utf8'))));
    expect(offenders).toEqual([]);
  });
});
