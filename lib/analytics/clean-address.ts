import { FILTER_GROUP_IDS } from '@/lib/api/schemas/catalog';
import { locales, type Locale } from '@/lib/i18n/config';
import { searchPath } from '@/lib/search/search-url';

/** The query keys that may leave the site, beside campaign marks (`utm_…`). A key not listed here is not sent. */
const SENT_KEYS: ReadonlySet<string> = new Set([
  ...FILTER_GROUP_IDS, 'sort', 'page', 'view', // the Listing
  'tab', // search
  'theme', // the articles list, with `sort` and `page`
]);

/**
 * The address Google is told in place of the real one (spec #549): no Order Code (ADR 0022), no eye power, no typed words.
 * The QR page has its Order Code in the path, where a fixed word takes its place. The fragment goes with the unlisted keys.
 */
export function cleanAddress(address: string): string {
  const { origin, pathname, searchParams } = new URL(address);
  const path = pathname.replace(/\/checkout\/qr\/.+/i, '/checkout/qr/order');
  const query = new URLSearchParams([...searchParams].filter(([key]) => key.startsWith('utm_') || SENT_KEYS.has(key))).toString();
  return `${origin}${path}${query && `?${query}`}`;
}

/** `search.noWordsTitle` and `search.title` of the dictionaries, which are too big to load on every page for this; the test holds the two together. */
const SEARCH_TITLES: Record<Locale, string> = { vi: 'Tìm kiếm | Vivimoon', en: 'Search | Vivimoon' };
const TITLE_WITH_WORDS = /^(Kết quả tìm kiếm cho|Search results for) “/;

/**
 * The title Google is told for an address: the tab's, without the words typed into search. A page can open before its title is
 * in the tab, so the search page's is told by its address, and the page after it never sends the one left there. Never empty:
 * Google reads the tab itself for a value it is not given.
 */
export function cleanTitle(address: string, title: string): string {
  const { pathname } = new URL(address);
  const locale = locales.find((l) => pathname === searchPath(l));
  if (locale) return SEARCH_TITLES[locale];
  return title && !TITLE_WITH_WORDS.test(title) ? title : 'Vivimoon';
}
