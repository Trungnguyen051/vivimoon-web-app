import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { getRedirectUrl } from 'next/experimental/testing/server';
import { proxy } from './proxy';
import { defaultLocale, homePath, locales } from '@/lib/i18n/config';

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
