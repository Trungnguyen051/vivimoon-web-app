import { SearchLg } from '@untitledui/icons';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArticleCard } from '@/components/commerce/article-card';
import { PopularKeywordChip } from '@/components/commerce/popular-keyword-chip';
import { ProductGrid } from '@/components/commerce/product-grid';
import { AccountEmptyState } from '@/components/layout/account-frame';
import { buttonVariants } from '@/components/ui/button';
import type { Product } from '@/lib/api/schemas/catalog';
import type { Article } from '@/lib/api/schemas/editorial';
import type { SearchOpening, SearchTab } from '@/lib/api/schemas/search';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { productListPath } from '@/lib/products/listing-url';
import { cn } from '@/lib/utils/cn';

type BlockProps = {
  /**
   * The heading is drawn on "Tất cả" only (`1336:33257`, `1351:23903`); a kind's own tab draws none (`1336:33415`, `1336:33557`,
   * `1351:24048`, `1351:24173`), where it still names the block for a screen reader.
   */
  headed: boolean;
  /**
   * The heading sits closer to its block: 16px, 8 on a phone, as the pages with a kind or everything missing draw it
   * (`1336:33715`, `1351:24434`), against 32 and 24 where both kinds were found (`1336:33257`, `1351:23903`).
   */
  tight: boolean;
  locale: Locale;
  dict: Dictionary;
};

function Block({ title, headed, tight, children }: Pick<BlockProps, 'headed' | 'tight'> & { title: string; children: ReactNode }) {
  return (
    <section className={cn('flex flex-col', tight ? 'gap-2 lg:gap-4' : 'gap-6 lg:gap-8')}>
      <h2 data-arrive className={headed ? 'text-title-24 text-neutral-1 lg:text-title-32' : 'sr-only'}>{title}</h2>
      {children}
    </section>
  );
}

/** The empty state of a kind, or of the whole Search (`all`). */
function EmptyBlock({ kind, action, dict }: { kind: SearchTab; action?: ReactNode; dict: Dictionary }) {
  return (
    <div data-arrive>
      <AccountEmptyState
        icon={<SearchLg />}
        title={dict.search.empty.title[kind]} text={dict.search.empty.text} action={action}
      />
    </div>
  );
}

function LensGrid({ lenses, words, locale, dict, firstEager }: { lenses: Product[]; words?: string; locale: Locale; dict: Dictionary; firstEager?: boolean }) {
  return <ProductGrid products={lenses} locale={locale} dict={dict} listId="search" viewKey={words} firstEager={firstEager} className="gap-2.75 lg:gap-4" />;
}

/**
 * The lenses a Search found, in the order received: the product list's cards, 4 to a row on desktop and 2 on a
 * phone (`1336:33338`, `1351:23975`). With none, the empty block and the way to the product list (`1408:90351`,
 * `1408:90404`). For the product list itself use `ProductGrid` with its own columns.
 *
 * @summary The results page's lenses.
 */
export function LensResults({ lenses, words, headed, tight, locale, dict }: BlockProps & {
  lenses: Product[];
  /** The words searched for. */
  words: string;
}) {
  const { shop } = dict.search.empty;
  return (
    <Block title={dict.search.tabs.lens} headed={headed} tight={tight}>
      {lenses.length > 0 ? <LensGrid lenses={lenses} words={words} locale={locale} dict={dict} firstEager /> : (
        <EmptyBlock
          kind="lens"
          dict={dict}
          action={
            <Link href={productListPath(locale)} className={cn(buttonVariants({ size: 'lg' }), 'max-lg:h-12')}>
              <span className="lg:hidden">{shop.mobile}</span>
              <span className="max-lg:hidden">{shop.desktop}</span>
            </Link>
          }
        />
      )}
    </Block>
  );
}

/**
 * The Articles a Search found, in the order received, with the typed words coloured in each title: 3 to a row on
 * desktop and 1 on a phone (`1336:33404`, `1351:24037`). With none, the same empty block with no button.
 *
 * @summary The results page's Articles.
 */
export function ArticleResults({ articles, words, headed, tight, locale, dict }: BlockProps & {
  articles: Article[];
  /** The words searched for. */
  words: string;
}) {
  return (
    <Block title={dict.search.tabs.blog} headed={headed} tight={tight}>
      {articles.length > 0 ? (
        <ul data-arrive="each" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {articles.map((article) => (
            <li key={article.slug}>
              <ArticleCard article={article} locale={locale} readingTime={dict.articles.readingTime} words={words} />
            </li>
          ))}
        </ul>
      ) : <EmptyBlock kind="blog" dict={dict} />}
    </Block>
  );
}

/**
 * What the page shows for a Search that finds nothing: the empty state, the popular keywords and the best-selling lenses
 * (`1336:33747`, `1351:24343`). Both lists are shown whole on both widths (spec #484), so a phone shows
 * every keyword where `1351:24421` draws five; an empty one is left out with its heading.
 *
 * @summary The results page's "nothing found".
 */
export function NothingFound({ opening, words, locale, dict }: {
  opening: SearchOpening;
  /** The words searched for. */
  words: string;
  locale: Locale;
  dict: Dictionary;
}) {
  const t = dict.search;
  return (
    <>
      <EmptyBlock kind="all" dict={dict} />
      {opening.keywords.length > 0 ? (
        <section data-arrive aria-label={t.popularKeywords} className="flex flex-col gap-3 lg:gap-4">
          <h2 className="text-body-14 text-neutral-1 lg:text-body-18">{t.popularKeywords}</h2>
          <ul className="flex flex-wrap gap-2">
            {opening.keywords.map((keyword) => (
              <li key={keyword} className="flex"><PopularKeywordChip keyword={keyword} locale={locale} /></li>
            ))}
          </ul>
        </section>
      ) : null}
      {opening.lenses.length > 0 ? (
        <Block title={t.suggested} headed tight>
          <LensGrid lenses={opening.lenses} words={words} locale={locale} dict={dict} />
        </Block>
      ) : null}
    </>
  );
}
