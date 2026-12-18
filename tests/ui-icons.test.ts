import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sourceFiles, isVendored, isTest, isStory, withoutComments } from './source-files';

const LUCIDE = /['"]lucide-react(?:\/[^'"]*)?['"]/;

const SHELL = [
  'components/layout/announcement-bar.tsx',
  'components/layout/header.tsx',
  'components/layout/mobile-nav.tsx',
  'components/layout/mega-nav.tsx',
  'components/layout/facet-browser.tsx',
  'components/layout/facet-value.tsx',
];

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
        LUCIDE.test(withoutComments(readFileSync(path, 'utf8'))),
    );
    expect(offenders).toEqual([]);
  });

  /** The site shell draws the designer's icons too (spec #326); a shell ticket adds each file it converts. */
  it.each(SHELL)('imports no lucide-react in %s', (path) => {
    expect(withoutComments(readFileSync(path, 'utf8'))).not.toMatch(LUCIDE);
  });
});
