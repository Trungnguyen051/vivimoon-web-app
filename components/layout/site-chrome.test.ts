import { describe, it, expect } from 'vitest';
import { locales } from '@/lib/i18n/config';
import { showsSiteChrome } from './site-chrome';

describe('showsSiteChrome', () => {
  it.each(locales)('is off on Home in %s', (locale) => {
    expect(showsSiteChrome(`/${locale}/home`)).toBe(false);
    expect(showsSiteChrome(`/${locale}/home/`)).toBe(false);
  });

  it.each(locales)('is on for the cart, checkout, the QR page and order success in %s', (locale) => {
    expect(showsSiteChrome(`/${locale}/cart`)).toBe(true);
    expect(showsSiteChrome(`/${locale}/checkout`)).toBe(true);
    expect(showsSiteChrome(`/${locale}/checkout/qr/VVM-ABC`)).toBe(true);
    expect(showsSiteChrome(`/${locale}/checkout/success`)).toBe(true);
    expect(showsSiteChrome(`/${locale}`)).toBe(true);
  });

  it.each(locales)('is on for look-alike paths that only start with "home" in %s', (locale) => {
    expect(showsSiteChrome(`/${locale}/homepage`)).toBe(true);
    expect(showsSiteChrome(`/${locale}/home-care`)).toBe(true);
    expect(showsSiteChrome(`/${locale}/home/anything`)).toBe(true);
    expect(showsSiteChrome(`/${locale}/products/home`)).toBe(true);
  });

  it('is on for a path whose first segment is not a locale', () => {
    expect(showsSiteChrome('/home')).toBe(true);
    expect(showsSiteChrome('/fr/home')).toBe(true);
  });
});
