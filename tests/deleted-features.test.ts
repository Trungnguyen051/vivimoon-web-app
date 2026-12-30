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
  // Writing Reviews is retired (#427): the write page's form and media field, the order line's Review state and its helper,
  // the schemas and limits, and the mock's write, delete, media and moderation functions.
  'ReviewForm', 'review-form', 'ReviewMediaField', 'review-media-field', 'OrderLineReview', 'order-line-review',
  'reviewableLine', 'ReviewableLine', 'hasLiveReview', 'line-review', 'lineReviewSchema', 'LineReview',
  'reviewCreateSchema', 'ReviewCreate', 'REVIEW_MEDIA_LIMITS', 'REVIEW_TEXT_LIMITS', 'ReviewMediaRef',
  'writeReview', 'getLineReview', 'createReview', 'deleteReview', 'saveReviewMedia', 'getReviewMedia', 'isReviewMediaPublic',
  'uploadFile', 'moderateReview', 'resetMockReviewsState', 'withWrittenReviews', 'sniffMediaType', 'mp4DurationSeconds', 'review-media',
  // Order history (#429): the old card with its own cancel dialog and status rule; the new `OrderCard` draws what the order's actions allow.
  'OrderHistoryCard', 'order-history-card',
  // Account info (#428): the delete-account dialog's strings (`DELETE /api/account` stays, with no screen: ADR 0039), the sign-out
  // button's dictionary prop and the old page's date and Default Rx formatters (`changePassword` and `defaultRx` are too common to guard).
  'deleteAccount', 'deleteTitle', 'deleteBody', 'signOutDict', 'fmtRx', 'fmtDob',
  // The order detail (#432): the old inline actions with their "back to orders" button and "unavailable" line, the payment step of the timeline.
  'OrderActions', 'order-actions', 'backToOrders', 'payOnDelivery',
  // The voucher wallet (#431): the old page's discount label (the wallet's ticket writes the condition as the cart's does) and the mock's one-list validity check.
  'discountLabel', 'isCurrentlyValid',
  // The address page (#435): the inline-form manager and the old page's dictionary words.
  'AddressesManager', 'addresses-manager', 'AddressEditor', 'addNew',
  // Search (#489, #490): the header's old box, and the Suggested Categories it showed (ADR 0031).
  'SearchBox', 'search-box', 'suggestedCategories', 'searchSuggestions',
  // Retiring points (#422): the earn rule, the ledger and its history, and the points a guest's order held by phone.
  'pointsToEarn', 'pointsEarnedFor', 'loyaltyHistory', 'loyaltyEntrySchema', 'LoyaltyEntry',
  'loyaltyBalanceSchema', 'LoyaltyBalance', 'claimHeld',
  // The FAQ page (#502, ADR 0032): the page, its accordion, its filter, the reads and fields only they and the old hub used, and
  // the copy of both, the hub's Topic tiles, policy paragraphs and searches and the 15-day return sentence included.
  'SupportFaqPage', 'FaqAccordion', 'FaqAnswer', 'faq-accordion', 'filterFaqEntries', 'FaqQuery', 'faq-filter',
  'listFeaturedFaqEntries', 'FEATURED_LIMIT', 'shortAnswer', 'CONTACT_CHANNELS', 'TOPIC_ICONS', 'COLOURED_FAMILIES',
  'topicNav', 'allTopics', 'noneInTopic', 'topicsTitle', 'policiesTitle', 'trackingTitle', 'contactTitle', 'contactSubtitle',
  'heroTitle', 'heroSubtitle', 'commonSearches', 'featuredTitle', 'seeDetail', 'seeAllFaq', 'clearSearch', 'returnPolicy',
  'returnsFaqHref', 'faq-links',
  // The Article page (#501): the lenses inside an Article, its closing banner with the two links it ended on, and the table that
  // led a Reading Theme to a collection.
  'reading-themes', 'READING_THEME_ENTRIES', 'ReadingThemeEntry', 'ReadingThemeDestination', 'readingThemeEntry', 'readingThemeDestination',
  'readingThemeHref', 'readingThemeQuery', 'inThisArticle', 'collectionBannerTitle', 'collectionBannerCount', 'collectionBannerCta',
  'backToIndex', 'browseAll',
  // The Knowledge list (#503): the old index's layout rule, its cards and the byline they wrote.
  'knowledgeIndexLayout', 'articleDateline', 'ArticleCards', 'article-cards',
  // The designer's answers (#311): the Knowledge list's own Makeup Looks section, now the VIVIMOON TV carousel, and the "Đã thanh toán" step.
  'MakeupLooks', 'makeupLookSchema', 'paidStep',
  // The phone's "Chọn độ cận" sheet (designer answer 18): the product page's bar acts on the page's own buy box everywhere.
  'PowerSheet',
];

/** Each answers 404: no `route.ts` resolves it. Sample values stand in for the dynamic segments. */
const DELETED_ROUTES = [
  '/api/reviews/r1/helpful',
  '/api/products/aqua-daily-clear/reviews',
  '/api/products/aqua-daily-clear/reviews/eligibility',
  '/api/products/aqua-daily-clear/gallery',
  // Writing Reviews (#427).
  '/api/orders/o1/reviews',
  '/api/reviews/r1',
  '/api/reviews/media',
  '/api/reviews/media/m1',
];

/** The write page (#427) and the points page (#426): no `page.tsx` resolves them (the locale is part of the path here). */
const DELETED_PAGES = ['/en/account/orders/o1/review/l1', '/en/account/loyalty'];

const THIS_FILE = 'tests/deleted-features.test.ts';

// Built once: a pattern per name per file timed this guard out on a busy machine.
const PATTERNS = DELETED_NAMES.map((name) => ({ name, pattern: new RegExp(`(?<![\\w-])${name}(?![\\w-])`) }));
const namesIn = (source: string) => {
  const code = withoutComments(source);
  return PATTERNS.filter(({ pattern }) => pattern.test(code)).map(({ name }) => name);
};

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

  it.each(DELETED_ROUTES)('%s has no route handler', (route) => {
    expect(resolveRoute('app', pathSegments(route, { stripLocale: false }), false, 'route.ts')).toBeNull();
  });

  it.each(DELETED_PAGES)('%s has no page', (route) => {
    expect(resolveRoute(SEGMENT_ROOT, pathSegments(route, { stripLocale: true }))).toBeNull();
  });

  it('reads code, not comments, and whole names only', () => {
    expect(namesIn("// the old BundleOffer block\nimport { ReviewsListItem } from './x';")).toEqual([]);
    expect(namesIn("<HelpfulButton />\nimport { useBuyBoxStore } from '@/features/cart/buy-box-store';"))
      .toEqual(['HelpfulButton', 'useBuyBoxStore', 'buy-box-store']);
  });

  it('finds a route handler and a page that still exist', () => {
    expect(resolveRoute('app', pathSegments('/api/orders/o1', { stripLocale: false }), false, 'route.ts')).not.toBeNull();
    expect(resolveRoute(SEGMENT_ROOT, pathSegments('/en/account/orders/o1', { stripLocale: true }))).not.toBeNull();
  });
});
