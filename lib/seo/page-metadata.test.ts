import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fixedPageMetadata, pageMetadata, siteMetadata } from './page-metadata';

const noindex = { index: false, follow: false };
/** Next merges a page's metadata over the root layout's key by key (its generateMetadata docs, "Merging"). */
const merged = (page: Parameters<typeof pageMetadata>[0]) => ({ ...siteMetadata(page.locale), ...pageMetadata(page) });

// The developer's own setting must not reach the assertions.
beforeEach(() => vi.stubEnv('SITE_URL', ''));
afterEach(() => vi.unstubAllEnvs());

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

describe('addresses, by SITE_URL', () => {
  const listed = { locale: 'vi', path: '/articles', title: 'Kiến thức', listed: true } as const;
  const picture = { url: 'https://example.com/share.png', width: 1200, height: 630, alt: 'Vivimoon' };

  describe('set', () => {
    beforeEach(() => vi.stubEnv('SITE_URL', 'https://example.com'));

    it('gives a listed Vietnamese page its canonical address, its share address and the picture', () => {
      expect(merged(listed)).toMatchObject({
        alternates: { canonical: 'https://example.com/vi/articles' },
        openGraph: { url: 'https://example.com/vi/articles', images: [picture] },
      });
    });

    it.each([
      ['an unlisted page', { ...listed, path: '/cart', listed: false }, 'https://example.com/vi/cart'],
      ['an English page', { ...listed, locale: 'en' } as const, 'https://example.com/en/articles'],
    ])('gives %s a share address but no canonical one', (_, facts, url) => {
      expect(merged(facts)).not.toHaveProperty('alternates');
      expect(merged(facts).openGraph).toEqual({ url, images: [picture] });
    });

    it('gives a page that names no address of its own the picture alone', () => {
      expect(siteMetadata('vi').openGraph).toEqual({ images: [picture] });
    });
  });

  describe('empty', () => {
    it.each([listed, { ...listed, listed: false }, { ...listed, locale: 'en' } as const])('writes no address at all (%o)', (facts) => {
      expect(merged(facts)).not.toHaveProperty('alternates');
      expect(merged(facts)).not.toHaveProperty('openGraph');
    });
  });

  it('malformed fails, naming the setting', () => {
    vi.stubEnv('SITE_URL', 'example.com');
    expect(() => pageMetadata(listed)).toThrow('SITE_URL');
    expect(() => siteMetadata('vi')).toThrow('SITE_URL');
  });
});
