import { notFound } from 'next/navigation';
import { ProductOutline } from '@/components/commerce/product-outline';
import { PageOutline } from '@/components/layout/page-outline';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { buyBoxSpecLine } from '@/lib/products/plp-card';
import { readProduct } from '@/lib/products/read-product';

/**
 * What stands above the loading screen. An unknown lens is still answered 404: the loading screen's first byte fixes the answer at 200
 * (spec #585). It also gives the loading screen the lens's picture, so a tapped card's picture grows into it at once.
 */
export default async function ProductLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const product = await readProduct(slug);
  if (!product) notFound();
  return (
    <PageOutline
      outline={(
        // Counts and texts, not the lens: every lens link in view reads this ahead.
        <ProductOutline
          productId={product.id}
          image={product.images[0]}
          pictureCount={product.images.length}
          name={product.name}
          specLine={buyBoxSpecLine(product, getDictionary(locale), locale)}
          requiresRx={product.requiresRx}
          powerCount={product.powers.length}
          hasGiftBox={!!product.giftBox}
        />
      )}
    >
      {children}
    </PageOutline>
  );
}
