import Link from 'next/link';
import type { Locale } from '@/lib/i18n/config';
import { searchHref } from '@/lib/search/search-url';
import type { PanelLinkProps } from './panel-link';

/**
 * One popular keyword, a link to its results ("Search/ Chip", Phổ biến, `1333:1330`). Lay several out in a wrapping row, 8px
 * apart. For a filter that can be taken off use `FilterChip`.
 *
 * @summary A popular keyword's chip, opening its results.
 */
export function PopularKeywordChip({ keyword, locale, ...link }: PanelLinkProps & {
  /** The words to search for, shown as they are. */
  keyword: string;
  locale: Locale;
}) {
  return (
    <Link
      {...link}
      href={searchHref(locale, keyword)}
      prefetch={false}
      className="inline-flex rounded-full border border-primary-3 bg-primary-1 px-3.5 py-2 text-body-14 text-primary-5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {keyword}
    </Link>
  );
}
