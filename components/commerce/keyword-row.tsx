import Link from 'next/link';
import { ArrowUpRight, SearchLg } from '@untitledui/icons';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { searchHref } from '@/lib/search/search-url';
import type { PanelLinkProps } from './panel-link';

/**
 * One suggested keyword in the search panel ("Search/ Suggestion", `1333:1333`): its words open that Search's results at
 * once, its arrow only hands them over to be typed on from (note `1334:34159`). A popular keyword is a `PopularKeywordChip`.
 *
 * @summary A keyword suggestion: words that search, and an arrow that only fills the field.
 */
export function KeywordRow({ keyword, locale, dict, onFill, ...link }: PanelLinkProps & {
  /** The words to search for, shown as they are. */
  keyword: string;
  locale: Locale;
  dict: Dictionary;
  /** Puts the words in the field; searches nothing. */
  onFill: (keyword: string) => void;
}) {
  return (
    <div className="flex">
      <Link
        {...link}
        href={searchHref(locale, keyword)}
        prefetch={false}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-l-xl py-2.5 pl-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <SearchLg aria-hidden className="size-4.5 shrink-0 text-neutral-3" />
        <span className="min-w-0 flex-1 wrap-break-word text-body-16 text-neutral-1">{keyword}</span>
      </Link>
      <button
        type="button"
        aria-label={fill(dict.search.panel.fill, { q: keyword })}
        onClick={() => onFill(keyword)}
        className="flex shrink-0 items-center rounded-r-xl px-3 text-neutral-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ArrowUpRight aria-hidden className="size-4.5" />
      </button>
    </div>
  );
}
