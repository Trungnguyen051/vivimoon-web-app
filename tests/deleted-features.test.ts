import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sourceFiles, withoutComments } from './source-files';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from './route-tree';

/**
 * What spec #384 deletes from the product page and quick-add (ADR 0037). A ticket that removes
 * the last use of one adds it here. Names are matched as whole words in code, not comments.
 */
const DELETED_NAMES = [
  'ReviewsList', 'ReviewsSummary', 'HelpfulButton', 'WriteReviewButton', 'ReviewSourceBadge', 'BundleOffer',
  'reviews-list', 'helpful-button', 'write-review-button', 'review-source-badge', 'bundle-offer',
  // The reads only they made: the product's reviews, which lines may review it, and the helpful vote,
  // with the schemas and helpful counts that went with them.
  'getReviews', 'reviewFilterSchema', 'ReviewFilter', 'reviewableLines', 'eligibleLineSchema', 'EligibleLine',
  'setHelpfulVote', 'HelpfulVoteResult', 'helpfulVoteCount', 'marketplaceHelpfulCount',
  'useBuyBoxStore', 'buy-box-store',
  // The buy box (#385): the colour selector.
  'VariantSelector', 'variant-selector',
  // The product page top (#388): the comfort, reassurance and spec table blocks, and the gallery read.
  'ComfortHighlight', 'comfort-highlight', 'ProductReassurance', 'product-reassurance', 'SpecTable', 'spec-table',
  'getGallery', 'lensGallerySchema', 'LensGallery',
  // Quick-add (#387): its rating went, and with it the last use of the stars.
  'RatingStars', 'rating-stars',
  // The sections (#391): the old carousel arrows, replaced by the shared section carousel.
  'CarouselNav', 'carousel-nav',
  // The Cart spec (#399, #405): the mini cart drawer and its store, the cart's upsell and the multi-tier bar.
  'MiniCart', 'mini-cart', 'useMiniCartStore', 'mini-cart-store', 'miniCart',
  'CartUpsell', 'cart-upsell', 'SpendTierProgress', 'spend-tier-progress', 'fillTier',
  // The Checkout spec (#411, #413): the old summary with its button inside and the voucher block, and the points spending they drew.
  'OrderSummary', 'order-summary', 'VoucherPicker', 'voucher-picker', 'usePoints', 'spendablePoints', 'pointsUsable', 'pointsUsed', 'pointsBalance', 'nextSpendTier', 'tierDiscount',
  // The checkout form (#414): the read-only delivery block (the Shipping Options are chosen now) and the member's address cards.
  'ShippingBlock', 'shipping-block', 'AddressCards', 'address-cards',
  // The two-level Address (#412): the label and its schema; district is a word in too many comments to guard here.
  'addressLabelSchema',
  // The success page (#415): the contact-masking helpers, and its points panel, order info and first-wear reads.
  // The QR page (#417): the bank-transfer details module, its account-number format and the QR page's save-image and COD switch.
  'BANK_TRANSFER', 'formatAccountNumber', 'bank-transfer', 'saveQr', 'switchToCod',
  'maskPhone', 'maskEmail', 'mask-contact', 'PointsBlock', 'OrderInfo', 'FirstWearReads', 'FirstWearRead', 'firstWearReads',
  // The account frame (#426): the mobile hub's `isHub` switch, which went with the menu-only page.
  'isHub',
];

/** Each answers 404: no `route.ts` resolves an `/api` one, no page a path under the locale. Sample values stand in for the dynamic segments. */
const DELETED_ROUTES = [
  '/api/reviews/r1/helpful',
  '/api/products/aqua-daily-clear/reviews',
  '/api/products/aqua-daily-clear/reviews/eligibility',
  '/api/products/aqua-daily-clear/gallery',
  // The points page (#426); the loyalty read stays for #422.
  '/account/loyalty',
];

const THIS_FILE = 'tests/deleted-features.test.ts';

const namesIn = (source: string) =>
  DELETED_NAMES.filter((name) => new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(withoutComments(source)));

describe('deleted features', () => {
  it('leaves no deleted component or store in the code', () => {
    const offenders = sourceFiles()
      .filter((path) => path !== THIS_FILE)
      .flatMap((path) => namesIn(readFileSync(path, 'utf8')).map((name) => `${path}: ${name}`));
    expect(offenders).toEqual([]);
  });

  it('names the mini cart, the upsell and the multi-tier bar, so one coming back is found (#405)', () => {
    expect(namesIn("import { MiniCart } from '@/components/commerce/mini-cart';\nuseMiniCartStore.getState();\n<CartUpsell />"))
      .toEqual(['MiniCart', 'mini-cart', 'useMiniCartStore', 'CartUpsell']);
    expect(namesIn("<SpendTierProgress />\nimport { x } from './spend-tier-progress';")).toEqual(['SpendTierProgress', 'spend-tier-progress']);
  });

  it.each(DELETED_ROUTES)('%s has no route handler or page', (route) => {
    const api = route.startsWith('/api/');
    expect(resolveRoute(api ? 'app' : SEGMENT_ROOT, pathSegments(route, { stripLocale: false }), false, api ? 'route.ts' : 'page.tsx')).toBeNull();
  });

  it('reads code, not comments, and whole names only', () => {
    expect(namesIn("// the old BundleOffer block\nimport { ReviewsListItem } from './x';")).toEqual([]);
    expect(namesIn("<HelpfulButton />\nimport { useBuyBoxStore } from '@/features/cart/buy-box-store';"))
      .toEqual(['HelpfulButton', 'useBuyBoxStore', 'buy-box-store']);
  });

  it('finds a route handler that still exists', () => {
    expect(resolveRoute('app', pathSegments('/api/reviews/r1', { stripLocale: false }), false, 'route.ts')).not.toBeNull();
  });
});
