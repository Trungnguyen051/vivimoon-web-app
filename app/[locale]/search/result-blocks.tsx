import type { ReactNode } from 'react';
import { ArticleCard } from '@/components/commerce/article-card';
import { ProductGrid } from '@/components/commerce/product-grid';
import type { Product } from '@/lib/api/schemas/catalog';
import type { Article } from '@/lib/api/schemas/editorial';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';

type BlockProps = {
  /** The heading is drawn on "Tất cả" only; on a kind's own tab it still names the block for a screen reader. */
  headed: boolean;
  locale: Locale;
  dict: Dictionary;
};

function Block({ title, headed, children }: { title: string; headed: boolean; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-6 lg:gap-8">
      <h2 className={headed ? 'text-title-24 text-neutral-1 lg:text-title-32' : 'sr-only'}>{title}</h2>
      {children}
    </section>
  );
}

/**
 * The lenses a Search found, in the order received: the product list's cards, 4 to a row on desktop and 2 on a
 * phone (`1336:33338`, `1351:23975`). For the product list itself use `ProductGrid` with its own columns.
 *
 * @summary The results page's lenses.
 */
export function LensResults({ lenses, headed, locale, dict }: BlockProps & { lenses: Product[] }) {
  return (
    <Block title={dict.search.tabs.lens} headed={headed}>
      <ProductGrid products={lenses} locale={locale} dict={dict} listId="search" className="gap-2.75 lg:gap-4" />
    </Block>
  );
}

/**
 * The Articles a Search found, in the order received, with the typed words coloured in each title: 3 to a row on
 * desktop and 1 on a phone (`1336:33404`, `1351:24037`).
 *
 * @summary The results page's Articles.
 */
export function ArticleResults({ articles, words, headed, locale, dict }: BlockProps & {
  articles: Article[];
  /** The words searched for. */
  words: string;
}) {
  return (
    <Block title={dict.search.tabs.blog} headed={headed}>
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {articles.map((article) => (
          <li key={article.slug}>
            <ArticleCard article={article} locale={locale} readingTime={dict.articles.readingTime} words={words} />
          </li>
        ))}
      </ul>
    </Block>
  );
}
