import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { ListingSort } from '@/components/commerce/listing-frame';
import { PageNumbers } from '@/components/commerce/page-numbers';
import { Arrive } from '@/components/layout/arrive';
import { PageContainer } from '@/components/layout/page-container';
import { PageTop } from '@/components/layout/page-top';
import { PageTransition } from '@/components/layout/page-transition';
import { TabLink, TabLinks } from '@/components/ui/tabs';
import { RememberSearch } from '@/features/recent-searches/remember-search';
import { search } from '@/lib/api/resources/search';
import { SEARCH_SORTS, SEARCH_TABS, searchPageCount, type SearchTab } from '@/lib/api/schemas/search';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { productListPath } from '@/lib/products/listing-url';
import { readSearch, searchHref } from '@/lib/search/search-url';
import { cn } from '@/lib/utils/cn';
import { ArticleResults, LensResults, NothingFound } from './result-blocks';
import { pageMetadata } from '@/lib/seo/page-metadata';

type SearchPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params, searchParams }: SearchPageProps): Promise<Metadata> {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const asked = readSearch(query);
  const t = getDictionary(locale).search;
  // Its words are the page, so a shared link keeps them: without them this address is the product list.
  const path = asked ? searchHref(locale, asked.q, asked.tab, asked).slice(`/${locale}`.length) : '/search';
  return pageMetadata({ locale, path, title: asked ? fill(t.title, { q: asked.q }) : t.noWordsTitle, listed: false });
}

/**
 * `/search?q=&tab=all|lens|blog`: what a Search found (desktop `1336:33257`, `1336:33415`, `1336:33557`; phone
 * `1351:23903`, `1351:24048`, `1351:24173`). The words, the tab, the sort and the page are the address (ADR 0031);
 * with no words it opens the product list. No frame draws the sort and the
 * page numbers: they are the product list's, placed as there (spec #484, Departs from Figma, `1336:33969`). A kind with nothing found shows its empty block (`1336:33642`, `1351:24249`); a Search that finds
 * nothing at all has no tabs and shows the opening content (`1336:33747`, `1351:24343`).
 */
export default async function SearchPage({ params, searchParams }: SearchPageProps) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const asked = readSearch(query);
  if (!asked) redirect(productListPath(locale));

  const { q, tab, sort } = asked;
  const dict = getDictionary(locale);
  const t = dict.search;
  const { lenses, lensTotal, articles, articleTotal, page } = await search.getResults(asked);
  const counts: Record<SearchTab, number> = { all: lensTotal + articleTotal, lens: lensTotal, blog: articleTotal };
  const opening = counts.all === 0 ? await search.getOpeningContent(locale) : null;
  const block = { headed: tab === 'all', tight: lensTotal === 0 || articleTotal === 0, locale, dict };
  // On desktop the frames set the "nothing found" page's parts 40px apart, a results page's 32.
  const column = cn('flex flex-col gap-6', opening ? 'lg:gap-10' : 'lg:gap-8');

  return (
    <PageTransition>
      <Arrive list={JSON.stringify(asked)} />
      <PageTop />
      <RememberSearch words={q} />
      <PageContainer className={cn(column, 'pt-6 pb-8 md:pt-6 md:pb-8 lg:pt-8 lg:pb-20', opening && 'lg:pt-10')}>
        {/* On a phone the row stays under the site header (note 1351:24549), edge to edge so no card shows beside it. */}
        {opening ? null : (
          <div data-arrive className="max-lg:sticky max-lg:top-(--site-header-height) max-lg:z-30 max-lg:-mx-4 max-lg:bg-white max-lg:px-4 md:max-lg:-mx-10 md:max-lg:px-10">
            <TabLinks aria-label={t.tabsLabel} className="w-full border-b border-neutral-5 lg:gap-8">
              {SEARCH_TABS.map((id) => (
                <TabLink key={id} href={searchHref(locale, q, id)} current={id === tab} className="shrink-0">
                  {fill(t.tabLabel, { label: t.tabs[id], count: counts[id] })}
                </TabLink>
              ))}
            </TabLinks>
          </div>
        )}

        {/* A phone's focused card stops below the header and the stuck row, not under them (WCAG 2.4.11). */}
        <div className={cn(column, tab !== 'all' && !opening && 'lg:gap-6', 'max-lg:[&_:is(a,button)]:scroll-mt-[calc(var(--site-header-height)+2.25rem)]')}>
          {opening ? <NothingFound opening={opening} words={q} locale={locale} dict={dict} /> : (
            <>
              {/* Right-aligned, 24px over the grid on a phone and 40 on desktop: the product list's toolbar. */}
              {tab === 'lens' && lensTotal > 0 ? <ListingSort dict={dict} sorts={SEARCH_SORTS} className="self-end lg:mb-4" /> : null}
              {tab !== 'blog' ? <LensResults {...block} lenses={lenses} words={q} /> : null}
              {tab !== 'lens' ? <ArticleResults {...block} articles={articles} words={q} /> : null}
              <PageNumbers
                page={page}
                pageCount={searchPageCount(tab, { lensTotal, articleTotal })}
                hrefFor={(n) => searchHref(locale, q, tab, { sort, page: n })}
                dict={dict}
              />
            </>
          )}
        </div>
      </PageContainer>
    </PageTransition>
  );
}
