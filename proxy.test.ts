import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { getRedirectUrl } from 'next/experimental/testing/server';
import { proxy } from './proxy';
import { defaultLocale, homePath, locales } from '@/lib/i18n/config';
import { SEARCH_MAX_LENGTH } from '@/lib/api/schemas/search';

const ORIGIN = 'https://vivimoon.test';

/** Where the proxy sends a request for `path`, or `null` when it lets it through. */
function redirectOf(path: string): string | null {
  const url = getRedirectUrl(proxy(new NextRequest(`${ORIGIN}${path}`)));
  return url ? new URL(url).pathname + new URL(url).search : null;
}

describe('proxy redirects (ADR-0029, ADR-0033)', () => {
  it('lands the bare domain on Home in the default locale, in one hop', () => {
    expect(redirectOf('/')).toBe(homePath(defaultLocale));
  });

  it.each(locales)('sends /%s to its own Home', (locale) => {
    expect(redirectOf(`/${locale}`)).toBe(homePath(locale));
  });

  it('gives an unprefixed address the default locale', () => {
    expect(redirectOf('/home')).toBe(`/${defaultLocale}/home`);
    expect(redirectOf('/products?sort=newest')).toBe(`/${defaultLocale}/products?sort=newest`);
  });

  it.each(locales)('lets a typed /%s page through', (locale) => {
    expect(redirectOf(`/${locale}/home`)).toBeNull();
    expect(redirectOf(`/${locale}/products`)).toBeNull();
  });

  // Signed out, an account address renders its empty frame with the pop-up (spec #343, ADR 0030).
  it.each(locales)('lets a /%s account address through with no session cookie', (locale) => {
    expect(redirectOf(`/${locale}/account`)).toBeNull();
    expect(redirectOf(`/${locale}/account/orders/VVM-1`)).toBeNull();
  });
});

describe.each(locales)('an old Search link, /%s/collection/<any>?q= (ADR 0031, #487)', (locale) => {
  it.each([
    'all-lenses?q=gray',
    'all-lenses?color=brown,black&rx=-1,-1&sort=price-asc&view=eye&page=2&q=%20gray%20&utm_source=zalo',
    'sale?replacement=monthly&q=gray',
    'all-lenses?q=gray&q=brown',
  ])('forwards %s to the Lens tab for the words, everything else dropped', (address) => {
    expect(redirectOf(`/${locale}/collection/${address}`)).toBe(`/${locale}/search?q=gray&tab=lens`);
  });

  it.each(['', '?color=brown', '?q=', '?q=%20%20', `?q=${'a'.repeat(SEARCH_MAX_LENGTH + 1)}`])('lets the list through with %s', (query) => {
    expect(redirectOf(`/${locale}/collection/all-lenses${query}`)).toBeNull();
  });
});

// The loading screen has answered 200 before the page could forward (#592).
describe.each(locales)('a Search without words, /%s/search', (locale) => {
  it.each(['', '?q=', '?q=%20%20', '?tab=lens', `?q=${'a'.repeat(SEARCH_MAX_LENGTH + 1)}`])('opens the product list (%s)', (query) => {
    expect(redirectOf(`/${locale}/search${query}`)).toBe(`/${locale}/collection/all-lenses`);
  });

  it('stays with words, whatever else the address holds', () => {
    expect(redirectOf(`/${locale}/search?q=gray&tab=lens`)).toBeNull();
  });
});
