import { describe, it, expect } from 'vitest';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fixedPageMetadata, pageMetadata, siteMetadata } from './page-metadata';

const noindex = { index: false, follow: false };
/** Next merges a page's metadata over the root layout's key by key (its generateMetadata docs, "Merging"). */
const merged = (page: Parameters<typeof pageMetadata>[0]) => ({ ...siteMetadata(page.locale), ...pageMetadata(page) });

describe('what search engines may list', () => {
  const listed = { path: '/articles', title: 'Kiến thức', listed: true };

  it('a listed Vietnamese page carries its own name and no robots mark', () => {
    const metadata = merged({ ...listed, locale: 'vi' });
    expect(metadata.title).toBe('Kiến thức');
    expect(metadata).not.toHaveProperty('robots');
  });

  it.each(locales)('an unlisted page is kept out, in %s', (locale) => {
    expect(merged({ locale, path: '/cart', title: 'Giỏ hàng', listed: false }).robots).toEqual(noindex);
  });

  it('an English page is kept out, listed or not', () => {
    expect(merged({ ...listed, locale: 'en' }).robots).toEqual(noindex);
  });
});

describe('titles', () => {
  it.each([
    ['vi', 'Vivimoon — Kính áp tròng chất lượng cao', 'Mua kính áp tròng theo ngày, theo tháng và kính áp tròng màu cao cấp tại Vivimoon.'],
    ['en', 'Vivimoon — High-Quality Contact Lenses', 'Shop premium daily, monthly, and colored contact lenses at Vivimoon.'],
  ] as const)('the site gives the suffix, the default title and the description in %s', (locale, title, description) => {
    expect(siteMetadata(locale)).toMatchObject({ title: { template: '%s | Vivimoon', default: title }, description });
  });

  it('a page with no name of its own leaves the default title standing', () => {
    expect(pageMetadata({ locale: 'vi', path: '/home', listed: true })).not.toHaveProperty('title');
  });
});

describe('a page with one address and a dictionary title', () => {
  const generateMetadata = fixedPageMetadata({ path: '/cart', listed: false, title: (dict) => dict.cart.title });
  const props = (locale: string) => ({ params: Promise.resolve({ locale }) });

  it.each(locales)('is named in %s', async (locale) => {
    expect(await generateMetadata(props(locale))).toEqual({ title: getDictionary(locale).cart.title, robots: noindex });
  });

  it('is not found under a language that does not exist', async () => {
    await expect(generateMetadata(props('fr'))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  });
});
