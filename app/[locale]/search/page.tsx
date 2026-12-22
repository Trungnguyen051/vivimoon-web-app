import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { ArticleCard } from '@/components/commerce/article-card';
import { ProductGrid } from '@/components/commerce/product-grid';
import { SearchField } from '@/components/commerce/search-field';
import { PageContainer } from '@/components/layout/page-container';
import { PageTransition } from '@/components/layout/page-transition';
import { TabLink, TabLinks } from '@/components/ui/tabs';
import { search } from '@/lib/api/resources/search';
import { SEARCH_TABS, type SearchTab } from '@/lib/api/schemas/search';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { productListPath } from '@/lib/products/listing-url';
import { readSearch, searchHref, searchPath } from '@/lib/search/search-url';

type SearchPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params, searchParams }: SearchPageProps): Promise<Metadata> {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  const asked = readSearch(query);
  // The page answers both with something else: not found, or the product list.
  if (!isLocale(locale) || !asked) return {};
  return { title: fill(getDictionary(locale).search.title, { q: asked.q }) };
}

/** One kind of result. Its heading is drawn on "Tất cả" only; on its own tab it still names the block for a screen reader. */
function ResultBlock({ title, headed, children }: { title: string; headed: boolean; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-6 lg:gap-8">
      <h2 className={headed ? 'text-title-24 text-neutral-1 lg:text-title-32' : 'sr-only'}>{title}</h2>
      {children}
    </section>
  );
}

/**
 * `/search?q=&tab=all|lens|blog`: what a Search found (desktop `1336:33257`, `1336:33415`, `1336:33557`; phone
 * `1351:23903`, `1351:24048`, `1351:24173`). The words and the tab are the address (ADR 0031); with no words it
 * opens the product list. A kind with nothing found is left out, heading included.
 */
export default async function SearchPage({ params, searchParams }: SearchPageProps) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const asked = readSearch(query);
  if (!asked) redirect(productListPath(locale));

  const { q, tab } = asked;
  const dict = getDictionary(locale);
  const t = dict.search;
  const { lenses, lensTotal, articles, articleTotal } = await search.getResults(asked);
  const counts: Record<SearchTab, number> = { all: lensTotal + articleTotal, lens: lensTotal, blog: articleTotal };

  return (
    <PageTransition>
      {/* `data-footer-flush`: every frame draws the footer straight under the page's own bottom padding. */}
      <PageContainer data-footer-flush className="flex flex-col gap-6 pt-5 pb-8 md:pt-5 md:pb-8 lg:gap-8 lg:pt-8 lg:pb-20">
        <div className="flex flex-col gap-2 lg:gap-3">
          <h1 className="text-title-24 wrap-anywhere text-neutral-1 lg:text-title-48">
            <span className="lg:hidden">{fill(t.resultsFor, { q })}</span>
            <span className="max-lg:hidden">{fill(t.title, { q })}</span>
          </h1>
          {/* Keyed on the words: a new Search, or Back to an older one, fills it again. */}
          <SearchField key={q} action={searchPath(locale)} dict={t.field} defaultValue={q} className="lg:w-180" />
        </div>

        {/* On a phone the row stays under the site header (note 1351:24549), edge to edge so no card shows beside it. */}
        <div className="max-lg:sticky max-lg:top-(--site-header-height) max-lg:z-30 max-lg:-mx-4 max-lg:bg-white max-lg:px-4 md:max-lg:-mx-10 md:max-lg:px-10">
          <TabLinks aria-label={t.tabsLabel} className="w-full overflow-x-auto border-b border-neutral-5 lg:gap-8">
            {SEARCH_TABS.map((id) => (
              <TabLink key={id} href={searchHref(locale, q, id)} current={id === tab} className="shrink-0">
                {fill(t.tabLabel, { label: t.tabs[id], count: counts[id] })}
              </TabLink>
            ))}
          </TabLinks>
        </div>

        {/* A phone's focused card stops below the header and the stuck row, not under them (WCAG 2.4.11). */}
        <div className="flex flex-col gap-6 max-lg:[&_:is(a,button)]:scroll-mt-[calc(var(--site-header-height)+2.25rem)] lg:gap-8">
          {lenses.length > 0 ? (
            <ResultBlock title={t.tabs.lens} headed={tab === 'all'}>
              <ProductGrid products={lenses} locale={locale} dict={dict} listId="search" className="gap-2.75 lg:gap-4" />
            </ResultBlock>
          ) : null}
          {articles.length > 0 ? (
            <ResultBlock title={t.tabs.blog} headed={tab === 'all'}>
              <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                {articles.map((article) => (
                  <li key={article.slug}>
                    <ArticleCard article={article} locale={locale} readingTime={dict.articles.readingTime} words={q} />
                  </li>
                ))}
              </ul>
            </ResultBlock>
          ) : null}
        </div>
      </PageContainer>
    </PageTransition>
  );
}
