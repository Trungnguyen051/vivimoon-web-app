import { describe, it, expect } from 'vitest';
import { FILTER_GROUP_IDS } from '@/lib/api/schemas/catalog';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { searchHref } from '@/lib/search/search-url';
import { siteMetadata } from '@/lib/seo/page-metadata';
import { cleanAddress, cleanTitle } from './clean-address';

const SITE = 'https://shop.test';
const CODE = 'VVM-ABC123';

describe('cleanAddress', () => {
  it.each([
    ['the order success page', `/vi/checkout/success?code=${CODE}`, '/vi/checkout/success'],
    ['the QR page', `/vi/checkout/qr/${CODE}`, '/vi/checkout/qr/order'],
    ['the QR page in English, with a query', `/en/checkout/qr/${CODE}?utm_source=zalo`, '/en/checkout/qr/order?utm_source=zalo'],
    ['a mistyped QR address', `/vi/Checkout/QR/${CODE}/${CODE}`, '/vi/checkout/qr/order'],
    ['Order Lookup', `/vi/orders/track?code=${CODE}`, '/vi/orders/track'],
    ['a Listing with a power and filters', '/vi/collection/all-lenses?color=brown,gray&rx=-2.5,-3&sort=newest&page=2&view=eye', '/vi/collection/all-lenses?color=brown%2Cgray&sort=newest&page=2&view=eye'],
    ['a Listing with a power alone', '/vi/collection/all-lenses?rx=-2.5,-3', '/vi/collection/all-lenses'],
    ['search with words', '/vi/search?q=0912345678&tab=lens&page=2', '/vi/search?tab=lens&page=2'],
    ['the articles list with words', '/vi/articles?theme=care&q=0912345678&sort=oldest&page=3', '/vi/articles?theme=care&sort=oldest&page=3'],
    ['campaign marks', '/vi/home?utm_source=fb&utm_medium=cpc&utm_campaign=tet', '/vi/home?utm_source=fb&utm_medium=cpc&utm_campaign=tet'],
    ['the sign-in pop-up’s keys', `/vi/home?auth=sign-in&next=/vi/checkout/qr/${CODE}`, '/vi/home'],
    ['an unknown key', '/vi/stores?phone=0912345678', '/vi/stores'],
    ['a key that only looks listed', '/vi/stores?Sort=x&xutm_source=y&colors=z', '/vi/stores'],
    ['a fragment', `/vi/product/aqua#${CODE}`, '/vi/product/aqua'],
    ['a malformed query', '/vi/stores?%E0%A4%A&=&code', '/vi/stores'],
    ['an address with nothing to clean', '/vi/product/aqua', '/vi/product/aqua'],
  ])('%s', (_name, address, sent) => {
    expect(cleanAddress(SITE + address)).toBe(SITE + sent);
  });

  it.each(FILTER_GROUP_IDS)('keeps the filter group %s', (id) => {
    expect(cleanAddress(`${SITE}/vi/collection/all-lenses?${id}=a`)).toBe(`${SITE}/vi/collection/all-lenses?${id}=a`);
  });
});

describe('cleanTitle', () => {
  const WORDS = '0912 “345” 678\nx';

  describe.each(locales)('in %s', (locale) => {
    const { search } = getDictionary(locale);
    // As the root layout writes a page's name into the tab.
    const { template } = siteMetadata(locale).title as { template: string };
    const tab = (name: string) => template.replace('%s', () => name);
    const typed = tab(fill(search.title, { q: WORDS }));

    it('names the search page without its words, whichever title is still in the tab', () => {
      for (const title of [typed, tab('Aqua'), '']) {
        expect(cleanTitle(SITE + searchHref(locale, WORDS), title)).toBe(tab(search.noWordsTitle));
      }
    });

    it('never sends the search page’s title from the next page, which can open before its own title is there', () => {
      expect(cleanTitle(`${SITE}/${locale}/product/aqua`, typed)).toBe('Vivimoon');
    });

    it('leaves every other title as it is, a quoted one too', () => {
      expect(cleanTitle(`${SITE}/${locale}/product/aqua`, tab('Aqua “Daily”'))).toBe(tab('Aqua “Daily”'));
    });
  });

  // Google reads the tab itself for what a command leaves out, and by then the tab may hold typed words.
  it('is never empty', () => {
    expect(cleanTitle(`${SITE}/vi/stores`, '')).toBe('Vivimoon');
  });
});
