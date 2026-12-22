import { catalog } from '@/lib/api/resources/catalog';
import { matchesSearch } from '@/lib/api/resources/catalog/search';
import { editorial } from '@/lib/api/resources/editorial';
import type { Product } from '@/lib/api/schemas/catalog';
import { SEARCH_PAGE_SIZES, searchQuerySchema, type SearchQuery, type SearchResults } from '@/lib/api/schemas/search';
import { includesEveryWord, localizedValues } from '@/lib/text/fold';

export const mockSearch = {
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
