import { describe, it, expect } from 'vitest';
import { articles, products } from '@/content/mock';
import { SEARCH_MAX_LENGTH, SEARCH_PAGE_SIZES, SEARCH_TABS, searchOpeningSchema, searchResultsSchema } from '@/lib/api/schemas/search';
import { locales } from '@/lib/i18n/config';
import { mockSearch } from './mock';

const titles = async (q: string) => (await mockSearch.getResults({ q, tab: 'blog' })).articles.map((a) => a.title.vi);

describe('the Search results read', () => {
  it('carries both totals on every tab, and only that tab’s first page', async () => {
    for (const tab of SEARCH_TABS) {
      // "lens" is on every lens and in most titles: more than the "all" tab shows of either.
      const found = await mockSearch.getResults({ q: 'lens', tab });
      searchResultsSchema.parse(found);
      expect(found.lensTotal).toBe(products.length);
      expect(found.articleTotal).toBeGreaterThan(SEARCH_PAGE_SIZES.all.articles);
      expect(found.lenses).toHaveLength(Math.min(SEARCH_PAGE_SIZES[tab].lenses, found.lensTotal));
      expect(found.articles).toHaveLength(Math.min(SEARCH_PAGE_SIZES[tab].articles, found.articleTotal));
    }
  });

  it('gives every lens the price its card shows', async () => {
    const { lenses } = await mockSearch.getResults({ q: 'lens', tab: 'lens' });
    expect(lenses.filter((lens) => !lens.cardPrice)).toEqual([]);
  });

  it('answers the words the frames draw: "gray" both, "đeo lens" Articles only, "kính râm" nothing', async () => {
    const gray = await mockSearch.getResults({ q: 'gray', tab: 'all' });
    expect(gray.lenses.slice(0, 2).map((lens) => lens.name).sort()).toEqual(['Savage Gray', 'Slayed Gray']);
    expect(gray.articles.map((a) => a.title.vi)).toEqual([
      'Savage Gray hay Slayed Gray: chọn lens xám nào cho mắt Á?',
      '3 cách makeup hợp lens Gray tông lạnh',
    ]);

    const wearing = await mockSearch.getResults({ q: 'đeo lens', tab: 'all' });
    expect(wearing.lensTotal).toBe(0);
    expect(wearing.articles.map((a) => a.title.vi)).toContain('Mắt nhạy cảm có đeo lens màu được không?');

    expect(await mockSearch.getResults({ q: 'kính râm', tab: 'all' }))
      .toEqual({ lenses: [], lensTotal: 0, articles: [], articleTotal: 0 });
  });

  it('matches an Article on its title, not its excerpt, whatever the accents, capitals and word order', async () => {
    const expected = await titles('đeo lens');
    expect(expected.length).toBeGreaterThan(0);
    expect(await titles('LENS deo')).toEqual(expected);
    // "oxy" is in an excerpt and in no title.
    expect(articles.some((a) => a.excerpt.vi.includes('oxy'))).toBe(true);
    expect(await titles('oxy')).toEqual([]);
  });

  it('orders Articles newest first', async () => {
    const dates = (await mockSearch.getResults({ q: 'lens', tab: 'blog' })).articles.map((a) => a.publishedAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('takes 1 to 100 characters, trimmed', async () => {
    expect((await mockSearch.getResults({ q: '  gray  ', tab: 'all' })).articleTotal).toBe(2);
    await expect(mockSearch.getResults({ q: '   ', tab: 'all' })).rejects.toThrow();
    await expect(mockSearch.getResults({ q: 'a'.repeat(SEARCH_MAX_LENGTH + 1), tab: 'all' })).rejects.toThrow();
  });
});

describe('the opening content read', () => {
  it('gives the six popular keywords the design draws, and as many in English', async () => {
    expect((await mockSearch.getOpeningContent('vi')).keywords)
      .toEqual(['Lens khoá ẩm', 'Gray', 'Lens cận', 'Trong suốt', 'Cách đeo lens', 'Lens 6 tháng']);
    // The schema holds each keyword once.
    expect(searchOpeningSchema.parse(await mockSearch.getOpeningContent('en')).keywords).toHaveLength(6);
  });

  it.each(locales)('offers only keywords that find something (%s)', async (locale) => {
    const { keywords } = await mockSearch.getOpeningContent(locale);
    expect(keywords.length).toBeGreaterThan(0);
    for (const q of keywords) {
      const { lensTotal, articleTotal } = await mockSearch.getResults({ q, tab: 'all' });
      expect(lensTotal + articleTotal, q).toBeGreaterThan(0);
    }
  });

  it('gives the four lenses that sold most, each with the price its card shows', async () => {
    const opening = searchOpeningSchema.parse(await mockSearch.getOpeningContent('vi'));
    const sold = products.map((lens) => lens.soldCount ?? 0).sort((a, b) => b - a);
    expect(opening.lenses.map((lens) => lens.soldCount)).toEqual(sold.slice(0, 4));
    expect(opening.lenses.filter((lens) => !lens.cardPrice)).toEqual([]);
  });
});
