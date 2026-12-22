import { popularKeywords } from '@/content/mock';
import { catalog } from '@/lib/api/resources/catalog';
import { matchesSearch } from '@/lib/api/resources/catalog/search';
import { editorial } from '@/lib/api/resources/editorial';
import type { Product } from '@/lib/api/schemas/catalog';
import {
  SEARCH_OPENING_LENSES, SEARCH_PAGE_SIZES, searchQuerySchema, type SearchOpening, type SearchQuery, type SearchResults,
} from '@/lib/api/schemas/search';
import type { Locale } from '@/lib/i18n/config';
import { includesEveryWord, localizedValues } from '@/lib/text/fold';

export const mockSearch = {
  /** The opening content read (spec #484): the popular keywords in the page's language and the best-selling lenses. */
  async getOpeningContent(locale: Locale): Promise<SearchOpening> {
    const lenses = await catalog.listProducts({ sort: 'bestselling' });
    return { keywords: popularKeywords[locale], lenses: lenses.slice(0, SEARCH_OPENING_LENSES) };
  },

  /**
   * The results read (spec #484): both totals and the first page of the asked tab. A lens matches on
   * the words shown on it, an Article on its title in either language. Lenses found by name come
   * first, then best-selling; Articles are newest first.
   */
  async getResults(query: SearchQuery): Promise<SearchResults> {
    const { q, tab } = searchQuerySchema.parse(query);
    const [allLenses, allArticles] = await Promise.all([catalog.listProducts({ sort: 'bestselling' }), editorial.listArticles()]);
    const named = (lens: Product) => Number(includesEveryWord(lens.name, q));
    const lenses = allLenses.filter((lens) => matchesSearch(lens, q)).sort((a, b) => named(b) - named(a));
    const articles = allArticles.filter((article) => localizedValues(article.title).some((title) => includesEveryWord(title, q)));
    const size = SEARCH_PAGE_SIZES[tab];
    return {
      lenses: lenses.slice(0, size.lenses),
      lensTotal: lenses.length,
      articles: articles.slice(0, size.articles),
      articleTotal: articles.length,
    };
  },
};

export type Search = typeof mockSearch;
