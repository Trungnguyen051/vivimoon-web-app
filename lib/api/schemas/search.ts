import { z } from 'zod';
import { productSchema } from './catalog';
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

/** What the results read is asked for. */
export const searchQuerySchema = z.object({ q: searchWordsSchema, tab: searchTabSchema });

/** The results read's answer: both totals, whichever tab was asked for, and that tab's lenses and Articles. */
export const searchResultsSchema = z.object({
  lenses: z.array(productSchema),
  lensTotal: z.number().int().nonnegative(),
  articles: z.array(articleSchema),
  articleTotal: z.number().int().nonnegative(),
});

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
