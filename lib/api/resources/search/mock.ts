import { popularKeywords } from '@/content/mock';
import { catalog } from '@/lib/api/resources/catalog';
import { editorial } from '@/lib/api/resources/editorial';
import type { Product } from '@/lib/api/schemas/catalog';
import {
  SEARCH_OPENING_LENSES, SEARCH_PAGE_SIZES, SEARCH_SUGGEST_MAX, searchPageCount, searchQuerySchema, searchSuggestQuerySchema,
  type SearchOpening, type SearchQuery, type SearchResults, type SearchSuggestions, type SearchSuggestQuery,
} from '@/lib/api/schemas/search';
import type { Locale } from '@/lib/i18n/config';
import { fold, includesEveryWord, localizedValues } from '@/lib/text/fold';
import { matchesSearch } from './match';

export const mockSearch = {
  /** The opening content read (spec #484): the popular keywords in the page's language and the best-selling lenses. */
  async getOpeningContent(locale: Locale): Promise<SearchOpening> {
    const lenses = await catalog.listProducts({ sort: 'bestselling' });
    return { keywords: popularKeywords[locale], lenses: lenses.slice(0, SEARCH_OPENING_LENSES) };
  },

  /**
   * The suggestions read (spec #484): the first lenses and Articles the results page would show, with both totals, and
   * keywords: the typed words, then the lens names and the popular keywords that hold them, in small letters as drawn
   * (`1334:33667`). Each keyword is offered once and only when it finds something.
   */
  async getSuggestions(query: SearchSuggestQuery): Promise<SearchSuggestions> {
    const { q, locale } = searchSuggestQuerySchema.parse(query);
    const found = await this.getResults({ q, tab: 'all' });
    const names = found.lenses.map((lens) => lens.name);
    const offered = [...names, ...popularKeywords[locale]].filter((text) => includesEveryWord(text, q)).map((text) => text.toLowerCase());
    const keywords: string[] = [];
    for (const keyword of [q, ...offered]) {
      if (keywords.length === SEARCH_SUGGEST_MAX.keywords) break;
      if (keywords.some((other) => fold(other) === fold(keyword))) continue;
      const { lensTotal, articleTotal } = await this.getResults({ q: keyword, tab: 'all' });
      if (lensTotal + articleTotal > 0) keywords.push(keyword);
    }
    return {
      keywords,
      lenses: found.lenses.slice(0, SEARCH_SUGGEST_MAX.lenses), lensTotal: found.lensTotal,
      articles: found.articles.slice(0, SEARCH_SUGGEST_MAX.articles), articleTotal: found.articleTotal,
    };
  },

  /**
   * The results read (spec #484): both totals and one page of the asked tab, a page past the end
   * answered with the last. A lens matches on the words shown on it, an Article on its title in either
   * language. By default lenses found by name come first, then best-selling; Articles are newest first.
   */
  async getResults(query: SearchQuery): Promise<SearchResults> {
    const { q, tab, sort = 'default', page: asked = 1 } = searchQuerySchema.parse(query);
    const [allLenses, { featured, articles: others }] = await Promise.all([catalog.listProducts({ sort }), editorial.listArticles()]);
    // A Search looks through every Article, the featured one in its place by date.
    const allArticles = [...(featured ? [featured] : []), ...others].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    const named = (lens: Product) => Number(includesEveryWord(lens.name, q));
    const lenses = allLenses.filter((lens) => matchesSearch(lens, q));
    if (sort === 'default') lenses.sort((a, b) => named(b) - named(a));
    const articles = allArticles.filter((article) => localizedValues(article.title).some((title) => includesEveryWord(title, q)));
    const totals = { lensTotal: lenses.length, articleTotal: articles.length };
    const page = Math.min(asked, searchPageCount(tab, totals));
    const onPage = <T>(found: T[], size: number) => found.slice((page - 1) * size, page * size);
    const size = SEARCH_PAGE_SIZES[tab];
    return { lenses: onPage(lenses, size.lenses), articles: onPage(articles, size.articles), ...totals, page };
  },
};

export type Search = typeof mockSearch;
