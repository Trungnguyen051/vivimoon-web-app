import { z } from 'zod';
import { listingSortSchema, productSchema } from './catalog';
import { articleSchema } from './editorial';

/** The results page's tabs in the drawn order, as `?tab=` writes them (ADR 0031). */
export const SEARCH_TABS = ['all', 'lens', 'blog'] as const;
export const searchTabSchema = z.enum(SEARCH_TABS);

/** The longest Search, in characters: the field's limit and every read's. */
export const SEARCH_MAX_LENGTH = 100;

/** The typed words of a Search. */
export const searchWordsSchema = z.string().trim().min(1).max(SEARCH_MAX_LENGTH);

/** How many lenses and Articles one page of each tab holds. */
export const SEARCH_PAGE_SIZES: Record<SearchTab, { lenses: number; articles: number }> = {
  all: { lenses: 8, articles: 6 },
  lens: { lenses: 24, articles: 0 },
  blog: { lenses: 0, articles: 12 },
};

/** The Lens tab's sorts in the spec's order (#484, note `1336:33969`): the Listing's without "discount". */
export const searchSortSchema = listingSortSchema.extract(['default', 'bestselling', 'price-asc', 'price-desc', 'newest']);
export const SEARCH_SORTS = searchSortSchema.options;

/** What the results read is asked for: the sort is the Lens tab's, and "all" has one page. */
export const searchQuerySchema = z.object({
  q: searchWordsSchema,
  tab: searchTabSchema,
  sort: searchSortSchema.optional(),
  page: z.number().int().positive().optional(),
});

/** The results read's answer: both totals, whichever tab was asked for, and one page of that tab's lenses and Articles. */
export const searchResultsSchema = z.object({
  lenses: z.array(productSchema),
  lensTotal: z.number().int().nonnegative(),
  articles: z.array(articleSchema),
  articleTotal: z.number().int().nonnegative(),
  /** The page served: a page past the end is answered with the last one. */
  page: z.number().int().positive(),
});

/** How many pages the asked tab has, from 1; "all" is always one. */
export function searchPageCount(tab: SearchTab, { lensTotal, articleTotal }: Pick<SearchResults, 'lensTotal' | 'articleTotal'>): number {
  if (tab === 'all') return 1;
  const { lenses, articles } = SEARCH_PAGE_SIZES[tab];
  return Math.max(1, Math.ceil(tab === 'lens' ? lensTotal / lenses : articleTotal / articles));
}

/** How many best-selling lenses the opening content holds. */
export const SEARCH_OPENING_LENSES = 4;

/** The opening content: what Search shows with no words typed, and again when it finds nothing. */
export const searchOpeningSchema = z.object({
  /** The popular keywords in the page's language, in the order to show them, each once. */
  keywords: z.array(searchWordsSchema).refine((all) => new Set(all).size === all.length),
  lenses: z.array(productSchema).max(SEARCH_OPENING_LENSES),
});

export type SearchTab = z.infer<typeof searchTabSchema>;
export type SearchQuery = z.infer<typeof searchQuerySchema>;
export type SearchResults = z.infer<typeof searchResultsSchema>;
export type SearchOpening = z.infer<typeof searchOpeningSchema>;
