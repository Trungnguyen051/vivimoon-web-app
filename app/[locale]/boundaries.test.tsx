import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { defaultLocale, homePath, locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { BoundaryStringsProvider } from '@/components/layout/boundary-strings';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import LocaleNotFound from './not-found';
import LocaleError from './error';
import RootNotFound from '../not-found';

/** The button is followed into the real route tree, so a Home that moves breaks this, not a shopper. */
function expectHome(href: string | null, locale: (typeof locales)[number]) {
  expect(href).toBe(homePath(locale));
  expect(resolveRoute(SEGMENT_ROOT, pathSegments(href!, { stripLocale: true })), href!).not.toBeNull();
}

describe('the 404 and error buttons go to Home (ADR-0033)', () => {
  it.each(locales)('the 404 in %s', (locale) => {
    const dict = getDictionary(locale);
    render(
      <BoundaryStringsProvider value={{ locale, notFound: dict.notFound, errorPage: dict.errorPage }}>
        <LocaleNotFound />
      </BoundaryStringsProvider>,
    );
    expectHome(screen.getByRole('link', { name: dict.notFound.back }).getAttribute('href'), locale);
  });

  it.each(locales)('the error page in %s', (locale) => {
    const dict = getDictionary(locale);
    render(
      <BoundaryStringsProvider value={{ locale, notFound: dict.notFound, errorPage: dict.errorPage }}>
        <LocaleError error={new Error('boom')} retry={() => {}} />
      </BoundaryStringsProvider>,
    );
    expectHome(screen.getByRole('link', { name: dict.errorPage.back }).getAttribute('href'), locale);
  });

  it('the root 404, in the default locale', () => {
    render(<RootNotFound />);
    const dict = getDictionary(defaultLocale);
    expectHome(screen.getByRole('link', { name: dict.notFound.back }).getAttribute('href'), defaultLocale);
  });
});
