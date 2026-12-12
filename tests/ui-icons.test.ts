import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sourceFiles, isVendored, isTest, isStory, withoutComments } from './source-files';

/**
 * The kit draws its icons from `@untitledui/icons`, so a `lucide-react` import in the basic
 * components would be a second icon set nobody designed (#279). shadcn pastes lucide back in
 * with every `shadcn add`, so the swap only sticks while this holds. Screen code outside
 * `components/ui` still uses lucide until the screen tickets remove it.
 */
describe('component icons', () => {
  it('imports no lucide-react in components/ui', () => {
    const offenders = sourceFiles().filter(
      (path) =>
        isVendored(path) &&
        !isTest(path) &&
        !isStory(path) &&
        /['"]lucide-react(?:\/[^'"]*)?['"]/.test(withoutComments(readFileSync(path, 'utf8'))),
    );
    expect(offenders).toEqual([]);
  });
});
