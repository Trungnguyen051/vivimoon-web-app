import { searchTabSchema, searchWordsSchema, type SearchQuery, type SearchTab } from '@/lib/api/schemas/search';
import type { Locale } from '@/lib/i18n/config';
import { firstParam } from '@/lib/utils/search-params';

/** The results page's path: what the field's GET form opens. */
export const searchPath = (locale: Locale) => `/${locale}/search`;

/** A Search's address: its words and its tab, "Tất cả" written with no `tab` (ADR 0031). */
export function searchHref(locale: Locale, q: string, tab: SearchTab = 'all'): string {
  return `${searchPath(locale)}?${new URLSearchParams(tab === 'all' ? { q } : { q, tab })}`;
}

/** What `?q=&tab=` asks for, or null with no words. A malformed value counts as absent: too many words are no words, another tab is "Tất cả". */
export function readSearch(params: Record<string, string | string[] | undefined>): SearchQuery | null {
  const q = searchWordsSchema.safeParse(firstParam(params.q));
  if (!q.success) return null;
  const tab = searchTabSchema.safeParse(firstParam(params.tab));
  return { q: q.data, tab: tab.success ? tab.data : 'all' };
}
