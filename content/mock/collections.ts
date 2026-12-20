import type { Collection } from '@/lib/types';
import { products } from './products';

const byBadge = (badge: string) =>
  products.filter((p) => p.badges.includes(badge as never)).map((p) => p.id);

// Only `all-lenses` has a drawn banner; the others get a stand-in picture (spec #365, gap 15).
const STAND_IN_BANNER = '/images/hero-1.jpg';

export const collections: Collection[] = [
  {
    slug: 'all-lenses',
    title: { vi: 'Tất cả mẫu lens', en: 'All lenses' },
    bannerImage: '/images/collections/all-lenses.png',
    // The whole catalog, because `collection/[slug]` is the only listing route and every tile
    // opens it with a filter. Without this, a product in no themed collection is unreachable (#49).
    productIds: products.map((p) => p.id),
  },
  { slug: 'new-arrivals', title: { vi: 'Hàng mới về', en: 'New arrivals' }, bannerImage: STAND_IN_BANNER, productIds: byBadge('new') },
  { slug: 'bestsellers', title: { vi: 'Bán chạy', en: 'Best sellers' }, bannerImage: STAND_IN_BANNER, productIds: byBadge('bestseller') },
  { slug: 'sale', title: { vi: 'Giảm giá', en: 'Sale' }, bannerImage: STAND_IN_BANNER, productIds: byBadge('sale') },
  {
    slug: 'beginner-friendly',
    title: { vi: 'Lens cho người mới', en: 'Beginner-friendly lenses' },
    bannerImage: STAND_IN_BANNER,
    /*
     * PROVISIONAL — owner: Vivimoon. "Suited to a beginner" is a merchandising
     * judgement, not a catalog fact, so this stands in for one: daily clear lenses,
     * on the reasoning that a first-timer throwing the pair away each evening has
     * nothing to clean, store or mis-time. The guide's product row *is* this
     * Collection (#123), so it has to resolve — a row that pointed at nothing would
     * put "Xem tất cả" on a 404.
     */
    productIds: products
      .filter((p) => p.replacement === 'daily' && p.productLine === 'trongSuot')
      .map((p) => p.id),
  },
];
