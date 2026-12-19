import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { OPENER_STEPS } from '@/features/auth/opener';
import { sourceFiles } from './source-files';

/**
 * Nothing sends a shopper to a sign-in address any more: each control that needs a member opens
 * the pop-up over the page (spec #343, "Entry points"; ADR 0030). The three old addresses stay
 * only as opener routes, for bookmarks and authored content.
 *
 * An address is the step as a path segment ending the path: followed by a query, a hash, the
 * end of the string or an interpolation. So `/${locale}/sign-in?next=`, `'/vi/sign-up'`,
 * `/sign-in${query}` and `href: '/forgot-password'` match, while an import such as
 * `./sign-in-step` or `(auth)/sign-in/page` does not.
 * Tests are scanned too: a test asserting a push to an old address is asserting the old behaviour.
 */
const ADDRESS = new RegExp(`/(${OPENER_STEPS.join('|')})(?=[?#'"\`$])`);

const ALLOWED = new Set([
  // The opener routes themselves.
  ...OPENER_STEPS.map((step) => `app/[locale]/(auth)/${step}/page.tsx`),
  // Authored FAQ content keeps its link; the opener route opens the pop-up for it (#354).
  'content/mock/support.ts',
  // This guard's own red check.
  'tests/sign-in-addresses.test.ts',
]);

describe('sign-in addresses', () => {
  it('the pattern catches every way the app wrote one, and no import', () => {
    for (const written of ['`/${locale}/sign-in?next=${x}`', '`/${locale}/sign-up`', "href: '/forgot-password'", '"/en/sign-in#top"', '`/${locale}/sign-in${query}`']) {
      expect(ADDRESS.test(written), written).toBe(true);
    }
    for (const fine of ["'./sign-in-step'", "'@/app/[locale]/(auth)/sign-in/page'", '?auth=sign-in', 'the old /sign-in address']) {
      expect(ADDRESS.test(fine), fine).toBe(false);
    }
  });

  it('are linked, pushed or redirected to by no file but the opener routes', () => {
    const offenders = sourceFiles().filter((path) => !ALLOWED.has(path) && ADDRESS.test(readFileSync(path, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
