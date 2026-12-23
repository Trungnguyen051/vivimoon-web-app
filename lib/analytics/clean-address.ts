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
 * A path without an Order Code, which a fixed word replaces: all that is behind the QR page's address (no other page is that deep
 * under checkout), and elsewhere each part that holds the code's `VVM`, as on a mistyped address. Read decoded, as
 * `%63heckout` or `qr%2F…` would hide it; a path that cannot be read so, or is encoded twice, is not told at all.
 */
function cleanPath(pathname: string): string {
  let path: string;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return '/unreadable';
  }
  if (path.includes('%')) return '/unreadable';
  const clean = path.replace(/\/checkout\/[^/]+\/[^]+/i, '/checkout/qr/order').replace(/[^/]*vvm[^/]*/gi, 'order');
  return clean === path ? pathname : encodeURI(clean);
}

/**
 * The address Google is told in place of the real one (spec #549): no Order Code (ADR 0022), no Default Rx, no typed words.
 * The fragment is dropped, like every key not listed.
 */
export function cleanAddress(address: string): string {
  const { origin, pathname, searchParams } = new URL(address);
  const query = new URLSearchParams([...searchParams].filter(([key]) => key.startsWith('utm_') || SENT_KEYS.has(key))).toString();
  return `${origin}${cleanPath(pathname)}${query && `?${query}`}`;
}

/** `search.noWordsTitle` and `search.title` of the dictionaries, which are too big to load on every page for this; the test holds the two together. */
const SEARCH_TITLES: Record<Locale, string> = { vi: 'Tìm kiếm | Vivimoon', en: 'Search | Vivimoon' };
const TITLE_WITH_WORDS = /^(Kết quả tìm kiếm cho|Search results for) “/;

/**
 * The title Google is told for an address: the tab's, without the words typed into search, or undefined while the tab does not
 * hold this page's title yet. After a move it is empty for a moment (0.3 s measured), or could still be the search page's.
 */
export function cleanTitle(address: string, title: string): string | undefined {
  const { pathname } = new URL(address);
  const locale = locales.find((l) => pathname === searchPath(l));
  if (locale) return SEARCH_TITLES[locale];
  return title && !TITLE_WITH_WORDS.test(title) ? title : undefined;
}
