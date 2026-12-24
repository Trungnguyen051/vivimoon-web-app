import { articleSortSchema, readingThemeSchema, type ArticleSort, type ReadingTheme } from '@/lib/api/schemas/editorial';
import { productQuerySchema } from '@/lib/api/schemas/catalog';
import type { Locale } from '@/lib/i18n/config';
import { firstParam } from '@/lib/utils/search-params';

/** The cards on one of desktop's numbered pages (`1090:1433`). */
export const CARDS_PER_PAGE = 12;
/** The rows a phone shows first, and how many "Xem thêm bài viết" adds (`1141:12648`). */
export const ROWS_PER_STEP = 6;
/** How many related Articles an Article shows, however many the read returns (`2301:67448`, `1141:12809`). */
export const RELATED_SHOWN = 3;

/** What the Knowledge list's address holds. `page` is desktop's, `shown` a phone's; the rest narrows and orders both lists. */
export type ArticleListState = {
  theme?: ReadingTheme;
  q: string;
  sort: ArticleSort;
  page: number;
  shown: number;
};

/** What `?theme=&q=&sort=&page=&shown=` asks for. A malformed value counts as absent. */
export function readArticleList(params: Record<string, string | string[] | undefined>): ArticleListState {
  // The Listing's reading of `page`: digits only, from 1.
  const count = (key: string) => productQuerySchema.shape.page.safeParse(firstParam(params[key])).data;
  const shown = count('shown') ?? 0;
  return {
    theme: readingThemeSchema.safeParse(firstParam(params.theme)).data,
    q: firstParam(params.q)?.trim() ?? '',
    sort: articleSortSchema.safeParse(firstParam(params.sort)).data ?? 'newest',
    page: count('page') ?? 1,
    shown: shown > 0 && shown % ROWS_PER_STEP === 0 ? shown : ROWS_PER_STEP,
  };
}

/** The Knowledge list's path: what its search box opens. */
export const articleListPath = (locale: Locale) => `/${locale}/articles`;

/** The Knowledge list's address for a state, each default left out. A narrower or another order starts over: leave `page` and `shown` out. */
export function articleListHref(locale: Locale, { theme, q, sort, page = 1, shown = ROWS_PER_STEP }: Partial<ArticleListState>): string {
  const params = new URLSearchParams();
  if (theme) params.set('theme', theme);
  if (q) params.set('q', q);
  if (sort && sort !== 'newest') params.set('sort', sort);
  if (page > 1) params.set('page', String(page));
  if (shown > ROWS_PER_STEP) params.set('shown', String(shown));
  const query = params.toString();
  return query ? `${articleListPath(locale)}?${query}` : articleListPath(locale);
}
