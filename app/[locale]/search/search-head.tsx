'use client';
import { useSearchParams } from 'next/navigation';
import { SearchField } from '@/components/commerce/search-field';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { readSearch, searchHref, searchPath } from '@/lib/search/search-url';
import { paramsOf } from '@/lib/utils/search-params';

/** The results page's title and field. In the browser, because a layout is not given the address's words. */
export function SearchHead({ locale, dict }: { locale: Locale; dict: Pick<Dictionary['search'], 'resultsFor' | 'title' | 'field'> }) {
  const asked = readSearch(paramsOf(useSearchParams()));
  if (!asked) return null;
  const { q, tab } = asked;
  return (
    <>
      <h1 className="text-title-24 wrap-anywhere text-neutral-1 lg:text-title-48">
        <span className="lg:hidden">{fill(dict.resultsFor, { q })}</span>
        <span className="max-lg:hidden">{fill(dict.title, { q })}</span>
      </h1>
      {/* Keyed on the address: a tab, a sort, a page or another Search, which loads no page, fills it with its words again. The
          panel loads the page for the words already shown (`SearchPanel`), as this field's own Enter does. */}
      <SearchField key={searchHref(locale, q, tab, asked)} action={searchPath(locale)} dict={dict.field} defaultValue={q} className="lg:w-180" />
    </>
  );
}
