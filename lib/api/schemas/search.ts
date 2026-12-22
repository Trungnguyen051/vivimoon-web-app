import { z } from 'zod';
import { listingSortSchema, productSchema } from './catalog';
import { articleSchema } from './editorial';
import { defaultLocale, locales } from '@/lib/i18n/config';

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

/** From how many typed characters the panel asks for suggestions, and the suggest route answers. */
export const SEARCH_SUGGEST_MIN = 2;

/** The most of each kind the suggestions hold: what the desktop panel shows. A phone shows fewer (note `1350:23863`). */
export const SEARCH_SUGGEST_MAX = { keywords: 4, lenses: 4, articles: 3 } as const;

/** What the suggestions read is asked for: the words, and the language its keywords are in. */
export const searchSuggestQuerySchema = z.object({
  q: searchWordsSchema.min(SEARCH_SUGGEST_MIN),
  locale: z.enum(locales).default(defaultLocale),
});

/** Keywords in the order to show them, each once. */
const keywordsSchema = z.array(searchWordsSchema).refine((all) => new Set(all).size === all.length);

/** The suggestions read's answer: keywords, and the first lenses and Articles found with how many there are in all. */
export const searchSuggestionsSchema = z.object({
  keywords: keywordsSchema.refine((all) => all.length <= SEARCH_SUGGEST_MAX.keywords),
  lenses: z.array(productSchema).max(SEARCH_SUGGEST_MAX.lenses),
  lensTotal: z.number().int().nonnegative(),
  articles: z.array(articleSchema).max(SEARCH_SUGGEST_MAX.articles),
  articleTotal: z.number().int().nonnegative(),
});

/** How many best-selling lenses the opening content holds. */
export const SEARCH_OPENING_LENSES = 4;

/** The opening content: what Search shows with no words typed, and again when it finds nothing. */
export const searchOpeningSchema = z.object({
  /** The popular keywords in the page's language. */
  keywords: keywordsSchema,
  lenses: z.array(productSchema).max(SEARCH_OPENING_LENSES),
});

export type SearchTab = z.infer<typeof searchTabSchema>;
export type SearchQuery = z.infer<typeof searchQuerySchema>;
export type SearchResults = z.infer<typeof searchResultsSchema>;
export type SearchSuggestQuery = z.infer<typeof searchSuggestQuerySchema>;
export type SearchSuggestions = z.infer<typeof searchSuggestionsSchema>;
export type SearchOpening = z.infer<typeof searchOpeningSchema>;
