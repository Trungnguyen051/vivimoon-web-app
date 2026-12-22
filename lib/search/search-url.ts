import { productQuerySchema } from '@/lib/api/schemas/catalog';
import { searchQuerySchema, type SearchQuery, type SearchTab } from '@/lib/api/schemas/search';
import type { Locale } from '@/lib/i18n/config';
import { firstParam } from '@/lib/utils/search-params';

/** The results page's path: what the field's GET form opens. */
export const searchPath = (locale: Locale) => `/${locale}/search`;

/** A Search's address: its words, tab, sort and page, each default ("Tất cả", "Mặc định", page 1) left out (ADR 0031). */
export function searchHref(locale: Locale, q: string, tab: SearchTab = 'all', { sort = 'default', page = 1 }: Pick<SearchQuery, 'sort' | 'page'> = {}): string {
  const params = new URLSearchParams({ q });
  if (tab !== 'all') params.set('tab', tab);
  if (sort !== 'default') params.set('sort', sort);
  if (page > 1) params.set('page', String(page));
  return `${searchPath(locale)}?${params}`;
}

/**
 * What `?q=&tab=&sort=&page=` asks for, or null with no words. A malformed value counts as absent: too many words are no
 * words, another tab is "Tất cả". Only the Lens tab has a sort, and "Tất cả" has no pages.
 */
export function readSearch(params: Record<string, string | string[] | undefined>): SearchQuery | null {
  const { shape } = searchQuerySchema;
  const q = shape.q.safeParse(firstParam(params.q));
  if (!q.success) return null;
  const tab = shape.tab.safeParse(firstParam(params.tab)).data ?? 'all';
  // The Listing's reading of `page`: digits only, from 1.
  const page = productQuerySchema.shape.page.safeParse(firstParam(params.page)).data;
  return {
    q: q.data,
    tab,
    sort: tab === 'lens' ? shape.sort.safeParse(firstParam(params.sort)).data : undefined,
    page: tab !== 'all' ? shape.page.safeParse(page).data : undefined,
  };
}
