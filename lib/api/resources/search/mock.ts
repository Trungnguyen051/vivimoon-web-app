import { popularKeywords } from '@/content/mock';
import { catalog } from '@/lib/api/resources/catalog';
import { matchesSearch } from '@/lib/api/resources/catalog/search';
import { editorial } from '@/lib/api/resources/editorial';
import type { Product } from '@/lib/api/schemas/catalog';
import {
  SEARCH_OPENING_LENSES, SEARCH_PAGE_SIZES, searchPageCount, searchQuerySchema, type SearchOpening, type SearchQuery, type SearchResults,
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
   * The results read (spec #484): both totals and one page of the asked tab, a page past the end
   * answered with the last. A lens matches on the words shown on it, an Article on its title in either
   * language. By default lenses found by name come first, then best-selling; Articles are newest first.
   */
  async getResults(query: SearchQuery): Promise<SearchResults> {
    const { q, tab, sort = 'default', page: asked = 1 } = searchQuerySchema.parse(query);
    const [allLenses, allArticles] = await Promise.all([catalog.listProducts({ sort }), editorial.listArticles()]);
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
