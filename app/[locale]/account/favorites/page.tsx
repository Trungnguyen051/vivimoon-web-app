import { notFound } from 'next/navigation';
import { Heart } from '@untitledui/icons';
import { AccountTitle } from '@/components/layout/account-frame';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { FavoritesGrid } from './favorites-grid';
import type { Product } from '@/lib/api/schemas/catalog';
import { Arrive } from '@/components/layout/arrive';
import { PageTop } from '@/components/layout/page-top';
import { PageTransition } from '@/components/layout/page-transition';
import { readAccount } from '../read-account';
import { SessionEnded } from '../session-ended';
import { fixedPageMetadata } from '@/lib/seo/page-metadata';

export const generateMetadata = fixedPageMetadata({ path: '/account/favorites', listed: false, title: (dict) => dict.favorites.title });

export default async function FavoritesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);

  const products = await readAccount<Product[]>('/api/account/favorites');
  // Signed out: the account layout shows the empty frame with the pop-up (spec #343).
  if (!products) return <SessionEnded />;

  return (
    <PageTransition>
      <PageTop once />
      <Arrive />
      <>
        <div className="flex flex-col gap-4 lg:gap-6">
          <AccountTitle>{dict.favorites.title}</AccountTitle>

          {products.length === 0 ? (
            <Empty data-arrive>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Heart />
                </EmptyMedia>
                <EmptyTitle>{dict.favorites.empty}</EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : (
            <FavoritesGrid products={products} locale={locale} dict={dict} listId="favorites" className="lg:grid-cols-3" firstEager />
          )}
        </div>
      </>
    </PageTransition>
  );
}
