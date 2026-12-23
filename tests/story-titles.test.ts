import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sourceFiles, isStory } from './source-files';

/**
 * Without a `title` in its meta Storybook names a story after its file path
 * ('auth/sign-up-step'), next to the capitalised 'UI/Button' of the older files. Every story
 * file sets a capitalised `title` itself ('<Group>/<ComponentName>'; the Foundations page is
 * its own group), so the sidebar reads as one set. A new group is added to the list on purpose.
 */
const GROUPS = [
  'UI', 'Kit', 'Commerce', 'Layout', 'Shell', 'Foundations',
  // One per feature.
  'About', 'Account', 'Auth', 'Cart', 'Checkout', 'Knowledge', 'Lookups', 'Products', 'Search', 'Support',
];

describe('story titles', () => {
  it('every story file sets an explicit title in a known group', () => {
    const offenders = sourceFiles().filter(
      (path) => isStory(path) && !GROUPS.includes(/\btitle:\s*(['"])(Foundations|\w+(?=\/[A-Z]))[^'"]*\1/.exec(readFileSync(path, 'utf8'))?.[2] ?? ''),
    );
    expect(offenders).toEqual([]);
  });
});
