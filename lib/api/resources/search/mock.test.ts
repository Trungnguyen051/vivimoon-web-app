import { describe, it, expect } from 'vitest';
import { articles, popularKeywords, products } from '@/content/mock';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { FEATURED_SLUG } from '@/lib/api/resources/editorial/mock';
import {
  SEARCH_MAX_LENGTH, SEARCH_PAGE_SIZES, SEARCH_SORTS, SEARCH_SUGGEST_MAX, SEARCH_TABS, searchOpeningSchema, searchResultsSchema, searchSuggestionsSchema,
} from '@/lib/api/schemas/search';
import { locales } from '@/lib/i18n/config';
import { fold } from '@/lib/text/fold';
import { withLongResults } from '@/tests/long-results';
import { mockSearch } from './mock';

const titles = async (q: string) => (await mockSearch.getResults({ q, tab: 'blog' })).articles.map((a) => a.title.vi);

describe('the Search results read', () => {
  it('looks through every Article, the one the Knowledge list features included, newest first', async () => {
    const all = [...articles].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    expect(await titles('khoá ẩm hay')).toEqual(all.filter((a) => a.slug === FEATURED_SLUG).map((a) => a.title.vi));
    expect((await mockSearch.getResults({ q: 'lens', tab: 'blog' })).articles.map((a) => a.publishedAt))
      .toEqual(all.filter((a) => Object.values(a.title).some((title) => fold(title).includes('lens'))).map((a) => a.publishedAt).slice(0, SEARCH_PAGE_SIZES.blog.articles));
  });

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
      .toEqual({ lenses: [], lensTotal: 0, articles: [], articleTotal: 0, page: 1 });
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

  it.each(SEARCH_SORTS)('orders every lens found by %s', async (sort) => {
    const slugs = async (q: string) => (await mockSearch.getResults({ q, tab: 'lens', sort })).lenses.map((lens) => lens.slug);
    const listed = await mockCatalog.listProducts({ sort });
    expect(await slugs('lens')).toEqual(listed.map((lens) => lens.slug));
    // "gray" finds lenses by name and by colour: the default puts the named ones first, any other sort does not.
    const gray = await slugs('gray');
    const isNamed = (slug: string) => listed.find((lens) => lens.slug === slug)!.name.includes('Gray');
    const found = listed.map((lens) => lens.slug).filter((slug) => gray.includes(slug));
    expect(gray).toEqual(sort === 'default' ? [...found.filter(isNamed), ...found.filter((slug) => !isNamed(slug))] : found);
  });

  it.each(['lens', 'blog'] as const)('answers any page of the %s tab, and a page past the last with the last', (tab) => withLongResults(async () => {
    const kind = tab === 'lens' ? 'lenses' : 'articles';
    const size = SEARCH_PAGE_SIZES[tab][kind];
    const first = searchResultsSchema.parse(await mockSearch.getResults({ q: 'lens', tab }));
    const total = tab === 'lens' ? first.lensTotal : first.articleTotal;
    const last = Math.ceil(total / size);
    expect(last).toBeGreaterThan(2);
    const seen: string[] = [];
    for (let page = 1; page <= last; page++) {
      const found = await mockSearch.getResults({ q: 'lens', tab, page });
      expect(found.page).toBe(page);
      expect(found[kind]).toHaveLength(page < last ? size : total - size * (last - 1));
      seen.push(...found[kind].map((item) => item.slug));
    }
    expect(new Set(seen).size).toBe(total);
    expect(await mockSearch.getResults({ q: 'lens', tab, page: 99 })).toEqual(await mockSearch.getResults({ q: 'lens', tab, page: last }));
  }));

  it('takes 1 to 100 characters, trimmed', async () => {
    expect((await mockSearch.getResults({ q: '  gray  ', tab: 'all' })).articleTotal).toBe(2);
    await expect(mockSearch.getResults({ q: '   ', tab: 'all' })).rejects.toThrow();
    await expect(mockSearch.getResults({ q: 'a'.repeat(SEARCH_MAX_LENGTH + 1), tab: 'all' })).rejects.toThrow();
  });
});

describe('the suggestions read', () => {
  it('answers the words the frames draw: "gray" with keywords, lenses and Articles, "kính râm" with nothing', async () => {
    const gray = searchSuggestionsSchema.parse(await mockSearch.getSuggestions({ q: 'gray', locale: 'vi' }));
    expect(gray.keywords).toEqual(['gray', 'savage gray', 'slayed gray']);
    expect(gray.lenses.slice(0, 2).map((lens) => lens.name)).toEqual(['Savage Gray', 'Slayed Gray']);
    expect(gray.articles.map((a) => a.slug)).toContain('savage-gray-hay-slayed-gray');
    expect(await mockSearch.getSuggestions({ q: 'kính râm', locale: 'vi' }))
      .toEqual({ keywords: [], lenses: [], lensTotal: 0, articles: [], articleTotal: 0 });
  });

  it('holds the first 4 lenses and 3 Articles of the results, each lens with its card price, and the real totals', async () => {
    const found = await mockSearch.getResults({ q: 'lens', tab: 'all' });
    const suggested = searchSuggestionsSchema.parse(await mockSearch.getSuggestions({ q: 'lens', locale: 'vi' }));
    expect(SEARCH_SUGGEST_MAX).toEqual({ keywords: 4, lenses: 4, articles: 3 });
    expect(suggested.lenses).toEqual(found.lenses.slice(0, 4));
    expect(suggested.lenses.filter((lens) => !lens.cardPrice)).toEqual([]);
    expect(suggested.articles).toEqual(found.articles.slice(0, 3));
    expect([suggested.lensTotal, suggested.articleTotal]).toEqual([found.lensTotal, found.articleTotal]);
    expect(suggested.lensTotal).toBeGreaterThan(4);
    expect(suggested.articleTotal).toBeGreaterThan(3);
  });

  it.each(locales)('offers the typed words first, then up to four in all, each once and each finding something (%s)', async (locale) => {
    const popular = popularKeywords[locale].map((keyword) => keyword.toLowerCase());
    for (const q of ['lens', 'LENS', 'gr', 'deo lens', ...popularKeywords[locale]]) {
      const { keywords } = await mockSearch.getSuggestions({ q, locale });
      expect(keywords[0]).toBe(q);
      expect(keywords.length).toBeLessThanOrEqual(4);
      expect(new Set(keywords.map(fold)).size, q).toBe(keywords.length);
      for (const keyword of keywords) {
        const { lensTotal, articleTotal } = await mockSearch.getResults({ q: keyword, tab: 'all' });
        expect(lensTotal + articleTotal, keyword).toBeGreaterThan(0);
      }
    }
    // No lens is named "lens", so what follows the typed words are the popular keywords of this language.
    const { keywords } = await mockSearch.getSuggestions({ q: 'lens', locale });
    expect(keywords.slice(1).length).toBeGreaterThan(0);
    expect(keywords.slice(1).filter((keyword) => !popular.includes(keyword))).toEqual([]);
  });

  it('takes 2 to 100 characters, trimmed', async () => {
    expect((await mockSearch.getSuggestions({ q: '  gray  ', locale: 'vi' })).keywords[0]).toBe('gray');
    await expect(mockSearch.getSuggestions({ q: ' g ', locale: 'vi' })).rejects.toThrow();
    await expect(mockSearch.getSuggestions({ q: 'a'.repeat(SEARCH_MAX_LENGTH + 1), locale: 'vi' })).rejects.toThrow();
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
