import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sourceFiles, isStory } from './source-files';

/**
 * Without a `title` in its meta Storybook names a story after its file path
 * ('auth/sign-up-step'), next to the capitalised 'UI/Button' of the older files. Every story
 * file sets a capitalised `title` itself ('<Group>/<ComponentName>'; the Foundations page is
 * its own group), so the sidebar reads as one set.
 */
describe('story titles', () => {
  it('every story file sets an explicit, capitalised title', () => {
    const offenders = sourceFiles().filter(
      (path) => isStory(path) && !/\btitle:\s*(['"])[A-Z][^'"]*\1/.test(readFileSync(path, 'utf8')),
    );
    expect(offenders).toEqual([]);
  });
});
