import { notFound } from 'next/navigation';
import { Heart } from '@untitledui/icons';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { ProductGrid } from '@/components/commerce/product-grid';
import type { Product } from '@/lib/api/schemas/catalog';
import { PageTransition } from '@/components/layout/page-transition';
import { readAccount } from '../read-account';

export default async function FavoritesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);

  const products = await readAccount<Product[]>('/api/account/favorites');
  // Signed out, nothing: the layout shows the empty frame with the pop-up (spec #343).
  if (!products) return null;

  return (
    <PageTransition>
      <>
        <div className="flex flex-col gap-8">
          <h1 className="text-lg font-semibold uppercase tracking-wide">{dict.favorites.title}</h1>

          {products.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Heart />
                </EmptyMedia>
                <EmptyTitle>{dict.favorites.empty}</EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : (
            <ProductGrid products={products} locale={locale} dict={dict} listId="favorites" className="lg:grid-cols-3" />
          )}
        </div>
      </>
    </PageTransition>
  );
}
