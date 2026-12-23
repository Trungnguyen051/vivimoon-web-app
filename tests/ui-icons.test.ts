import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sourceFiles, isVendored, isTest, isStory, withoutComments } from './source-files';

const LUCIDE = /['"]lucide-react(?:\/[^'"]*)?['"]/;

const SHELL = [
  'components/layout/announcement-bar.tsx',
  'components/layout/header.tsx',
  'components/layout/mobile-nav.tsx',
  'components/layout/mega-nav.tsx',
  'components/layout/facet-browser.tsx',
  'components/layout/facet-value.tsx',
];

/** Files the tickets of spec #365 touched (#367, #370); a later ticket of the spec adds each file it touches. */
const PRODUCTS = [
  'components/commerce/product-card.tsx',
  'components/commerce/product-grid.tsx',
  'components/commerce/quick-add.tsx',
  'app/[locale]/collection/[slug]/page.tsx',
  'app/[locale]/account/favorites/page.tsx',
  // Products Home read (#370).
  'app/[locale]/products/page.tsx',
  'components/commerce/hero-carousel.tsx',
  'components/commerce/category-grid.tsx',
  'components/commerce/shop-by-filter.tsx',
  'components/commerce/swipe-row.tsx',
  // Products Home: featured lenses, VIVIMOON TV, returns banner (#372).
  'components/commerce/featured-lens-carousel.tsx',
  'components/commerce/tv-carousel.tsx',
  'components/commerce/returns-banner.tsx',
  // Final review fixes (spec #365).
  'components/commerce/carousel-dots.tsx',
  'app/[locale]/product/[slug]/page.tsx',
  // Header product menu read (#375): every file it touches.
  'components/commerce/add-to-cart.tsx',
  'components/layout/search-panel.tsx',
  'app/[locale]/checkout/(flow)/qr/[code]/page.tsx',
  'lib/products/lens-line.ts',
  'content/mock/product-menu.ts',
  // Quick-add and the product page (spec #384): every file the buy box (#385) touches.
  'components/commerce/rx-selector.tsx',
  'components/commerce/use-buy-box.ts',
  'components/commerce/power-box.tsx',
  'components/commerce/power-chip.tsx',
  'lib/api/schemas/catalog.ts',
  'lib/api/schemas/rx.ts',
  'lib/products/rx-ranges.ts',
  'content/mock/products.ts',
  // The product page top (#388).
  'components/commerce/lens-viewer.tsx',
  'components/commerce/gift-box.tsx',
  // Quick-add and the flight (#387): every file it touches.
  'components/commerce/price-tag.tsx',
  'components/commerce/use-desktop.ts',
  'features/cart/fly-to-cart.ts',
  'lib/products/plp-card.ts',
  'lib/utils/breakpoints.ts',
  // Tones, buyers' photos, videos and related lenses (#391): every file it touches.
  'components/commerce/section-carousel.tsx',
  'components/commerce/makeup-tones.tsx',
  'components/commerce/buyer-photos.tsx',
  'components/commerce/product-videos.tsx',
  'components/commerce/collection-carousel.tsx',
  // The cart list (spec #399, #401).
  'components/commerce/cart-line-item.tsx',
  'components/commerce/cart-line-item.stories.tsx',
  'features/cart/use-line-powers.ts',
  'app/[locale]/cart/cart-view.tsx',
];

/** Files the tickets of spec #466 touched; a later ticket of the spec adds each file it touches. */
const LOOKUPS = [
  'app/[locale]/account/layout.tsx',
  'app/[locale]/account/orders/[id]/order-detail.tsx',
  'app/[locale]/account/orders/[id]/page.tsx',
  'app/[locale]/loyalty/loyalty-result.tsx',
  'app/[locale]/loyalty/loyalty-view.tsx',
  'app/[locale]/loyalty/page.tsx',
  'app/[locale]/orders/track/page.tsx',
  'app/[locale]/orders/track/track-view.tsx',
  'components/commerce/card-accordion.tsx',
  'components/commerce/club-faq.tsx',
  'components/commerce/club-moments.tsx',
  'components/commerce/club-reasons.tsx',
  'components/commerce/join-banner.tsx',
  'components/commerce/lookup-hero.tsx',
  'components/commerce/member-card.tsx',
  'components/commerce/order-detail-view.tsx',
  'components/commerce/order-lookup-form.tsx',
  'components/commerce/order-status-timeline.tsx',
  'components/commerce/spend-panel.tsx',
  'components/commerce/tier-table.tsx',
  'components/layout/site-shell.tsx',
  'features/auth/auth-popup.tsx',
  'features/auth/code-step.tsx',
  'features/auth/forgot-password-step.tsx',
  'features/auth/sign-up-step.tsx',
  'features/auth/step-popup.tsx',
];

/**
 * The kit draws its icons from `@untitledui/icons`, so a `lucide-react` import in the basic
 * components would be a second icon set nobody designed (#279). shadcn pastes lucide back in
 * with every `shadcn add`, so the swap only sticks while this holds. Screen code outside
 * `components/ui` still uses lucide until the screen tickets remove it.
 */
describe('component icons', () => {
  it('imports no lucide-react in components/ui', () => {
    const offenders = sourceFiles().filter(
      (path) =>
        isVendored(path) &&
        !isTest(path) &&
        !isStory(path) &&
        LUCIDE.test(withoutComments(readFileSync(path, 'utf8'))),
    );
    expect(offenders).toEqual([]);
  });

  /** The site shell draws the designer's icons too (spec #326); a shell ticket adds each file it converts. */
  it.each([...SHELL, ...PRODUCTS, ...LOOKUPS])('imports no lucide-react in %s', (path) => {
    expect(withoutComments(readFileSync(path, 'utf8'))).not.toMatch(LUCIDE);
  });
});
