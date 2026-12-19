import { products, accessories, collections, reviews, galleries } from '@/content/mock';
import { LISTING_PAGE_SIZE, parseProductQueryLoose, parseRxPair } from '@/lib/api/schemas/catalog';
import type {
  Accessory, CatalogItem, Collection, LensGallery, ListingAnswer, ListingSort, Product, ProductMenu, ProductQuery, Review, ReviewFilter,
  ReviewMediaRef, Variant,
} from '@/lib/api/schemas/catalog';
import type { LocalizedText } from '@/lib/api/schemas/editorial';
import { cheapestVariant } from '@/lib/products/cheapest-variant';
import { filterReviews } from '@/lib/products/reviews';
import { matchesSearch, suggestedCategories } from './search';
import { sphSteps } from '@/lib/products/rx-ranges';
import { filterGroups, listedOptions } from '@/content/mock/filter-groups';
import { productMenu } from '@/content/mock/product-menu';
import { splitSet } from '@/lib/products/listing-url';

/** The Collection that holds every lens: the Listing read's default. */
const ALL_LENSES = 'all-lenses';

/** Helpful Votes cast here, per Review id: the voting members. Seeded `helpfulVoteCount` is the base they add to. */
let helpfulVotes = new Map<string, Set<string>>();

export function resetMockHelpfulVotes(): void {
  helpfulVotes = new Map();
}

export type HelpfulVoteResult = 'not_found' | 'own_review' | { hasVoted: boolean; helpfulVoteCount: number };

/**
 * What a shopper may see: never the writer's account or the order line it's about, whatever the store
 * hands back; with a viewer, their per-Review flags.
 */
function toPublicReview({ authorUserId, orderId: _orderId, lineKey: _lineKey, ...review }: Review, viewerId?: string | null): Review {
  const voters = helpfulVotes.get(review.id);
  const counted = { ...review, helpfulVoteCount: review.helpfulVoteCount + (voters?.size ?? 0) };
  return viewerId
    ? { ...counted, isOwn: authorUserId === viewerId, hasVoted: voters?.has(viewerId) ?? false }
    : counted;
}

/** Lowest variant price, used for sorting. */
export function minPrice(product: Product): number {
  return cheapestVariant(product).price;
}

/**
 * Whether a lens is in stock in both eyes' powers (Default Rx, #196). "Có sẵn" is a stock
 * claim (#246), so a sold-out lens never matches. 0 for an eye is "any power" for that eye
 * (spec #365); otherwise a lens stating no range is matched by nothing. An unparseable `rx`
 * can only come from a caller that bypassed the schema.
 */
// shortcut: stock is per variant, not per power; swap this body when the backend supplies stock per power.
export function inStockForBothEyes(p: Product, rx: string): boolean {
  const pair = parseRxPair(rx);
  const range = p.sphRange;
  return pair !== null
    && p.variants.some((v) => v.stock > 0)
    && [pair.left, pair.right].every((sph) => sph === 0 || (range !== undefined && range.min <= sph && sph <= range.max));
}

/**
 * Whether a lens passes every filter group of the query: within a group any picked option, across
 * groups all of them. An id the groups do not list matches nothing, as an unknown colour always has.
 */
function applies(p: Product, query: ProductQuery): boolean {
  for (const group of filterGroups) {
    const picked = splitSet(query[group.id]);
    if (picked.length && !picked.some((id) => group.options.find((o) => o.id === id)?.matches(p))) return false;
  }
  if (query.rx !== undefined && !inStockForBothEyes(p, query.rx)) return false;
  return query.q === undefined || matchesSearch(p, query.q);
}

/** The discount a lens's cheapest variant carries, as a share of its compare-at price; 0 without one. */
// shortcut: worked out from the variant; read the lens's own discount field once #367 adds it to the schema.
function discountOf(p: Product): number {
  const { price, compareAtPrice } = cheapestVariant(p);
  return compareAtPrice ? (compareAtPrice - price) / compareAtPrice : 0;
}

/** What each sort orders by is the backend's; the mock's default is best-selling (spec #365). Stable, so ties keep the catalog order. */
function sortProducts(list: Product[], sort: ListingSort = 'default'): Product[] {
  switch (sort) {
    case 'default':
    case 'bestselling': return list.sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0));
    case 'newest': return list.sort((a, b) => Number(b.badges.includes('new')) - Number(a.badges.includes('new')));
    case 'price-asc': return list.sort((a, b) => minPrice(a) - minPrice(b));
    case 'price-desc': return list.sort((a, b) => minPrice(b) - minPrice(a));
    case 'discount': return list.sort((a, b) => discountOf(b) - discountOf(a));
    default: {
      const unhandled: never = sort;
      return unhandled;
    }
  }
}

/** The powers the Listing's dropdowns offer: the myopia steps the buy box stocks, nearest first. */
const LISTING_POWERS = sphSteps().filter((sph) => sph < 0).reverse();

/** A Suggested Category as the catalog returns it: its id, its name in both locales, the filter it opens, its size. */
export type SearchSuggestions = {
  categories: { id: string; label: LocalizedText; query: string; count: number }[];
  products: Product[];
  total: number;
};

/** The card's picture per Listing view, the first of each from the lens's gallery: the mock's stand-in for the backend's choice. */
function withCardImages(product: Product): Product {
  const gallery = galleries.find((g) => g.productId === product.id)?.contexts;
  if (!gallery) return product;
  return { ...product, cardImages: { closeUp: gallery.closeUp?.[0], eye: gallery.eye[0], face: gallery.face[0] } };
}

export const mockCatalog = {
  async getProductBySlug(slug: string): Promise<Product | null> {
    const product = products.find((p) => p.slug === slug);
    return product ? withWrittenReviews(product) : null;
  },

  /** Lenses only: accessories are never listed (Product Kind). Filtered, unpaged, in catalog order unless sorted. */
  async listProducts(query: ProductQuery = {}): Promise<Product[]> {
    const list = products.filter((p) => applies(p, query));
    return (query.sort ? sortProducts(list, query.sort) : list).map(withWrittenReviews);
  },

  /**
   * The Listing read (spec #365): a Collection, narrowed by the query's filters, Default Rx and
   * Search words, in its sort, one page of `LISTING_PAGE_SIZE`. With it, what the page draws its
   * controls from: the filter groups and the powers. A page past the end is answered with the
   * last page. Null for a Collection that does not exist.
   */
  async getListing(query: ProductQuery = {}, slug = ALL_LENSES): Promise<ListingAnswer | null> {
    const collection = collections.find((c) => c.slug === slug);
    if (!collection) return null;
    const result = sortProducts(
      products.filter((p) => collection.productIds.includes(p.id) && applies(p, query)),
      query.sort,
    );
    const page = Math.min(query.page ?? 1, Math.max(1, Math.ceil(result.length / LISTING_PAGE_SIZE)));
    return {
      collection,
      products: result.slice((page - 1) * LISTING_PAGE_SIZE, page * LISTING_PAGE_SIZE).map(withWrittenReviews).map(withCardImages),
      total: result.length,
      page,
      groups: filterGroups.map((group) => ({ id: group.id, options: listedOptions(group.id) })),
      powers: LISTING_POWERS,
    };
  },

  /** The header's product menu (spec #365): four groups in the drawn order, the lens ones built from the Listing read's filter groups. */
  async getProductMenu(): Promise<ProductMenu> {
    return productMenu;
  },

  /**
   * What the Search panel shows while typing (#260): up to three Suggested Categories with
   * how many lenses each holds, the first three results in best-selling order, and the total.
   */
  async searchSuggestions(q: string): Promise<SearchSuggestions> {
    const result = await this.listProducts({ q, sort: 'bestselling' });
    if (result.length === 0) return { categories: [], products: [], total: 0 };
    const categories = suggestedCategories(q, Infinity)
      .map((category) => ({
        ...category,
        count: products.filter((p) => applies(p, parseProductQueryLoose(Object.fromEntries(new URLSearchParams(category.query))))).length,
      }))
      .filter((category) => category.count > 0)
      .slice(0, 3);
    return { categories, products: result.slice(0, 3), total: result.length };
  },

  /** The cart's accessory variant picker reads this. */
  async listAccessories(): Promise<Accessory[]> {
    return [...accessories];
  },

  async getCollection(slug: string): Promise<Collection | null> {
    return collections.find((c) => c.slug === slug) ?? null;
  },

  async listCollections(): Promise<Collection[]> {
    return [...collections];
  },

  async getProductsByIds(ids: string[]): Promise<Product[]> {
    return ids
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p))
      .map(withWrittenReviews);
  },

  async getRelatedProducts(product: Product, limit = 8): Promise<Product[]> {
    return products
      .filter(
        (p) =>
          p.id !== product.id &&
          (p.productLine === product.productLine || p.replacement === product.replacement),
      )
      .slice(0, limit)
      .map(withWrittenReviews);
  },

  /** Approved Reviews only. With `viewerId`, each carries whether it's theirs and whether they voted. */
  async getReviews(productId: string, filter: ReviewFilter = {}, viewerId?: string | null): Promise<Review[]> {
    return filterReviews(reviews.filter((r) => r.productId === productId && r.status === 'approved'), filter)
      .map((r) => toPublicReview(r, viewerId));
  },

  /** Casts (`on`) or takes back a Helpful Vote. Idempotent, so a repeat never counts twice. */
  async setHelpfulVote(reviewId: string, userId: string, on: boolean): Promise<HelpfulVoteResult> {
    const review = reviews.find((r) => r.id === reviewId && r.status === 'approved');
    if (!review) return 'not_found';
    if (review.authorUserId === userId) return 'own_review';
    const voters = helpfulVotes.get(reviewId) ?? new Set<string>();
    if (on) voters.add(userId); else voters.delete(userId);
    helpfulVotes.set(reviewId, voters);
    return { hasVoted: on, helpfulVoteCount: review.helpfulVoteCount + voters.size };
  },

  /** `null` when the product has no gallery entry — the fallback signal the PDP branches on to render the plain `ProductGallery` instead. */
  async getGallery(productId: string): Promise<LensGallery | null> {
    return galleries.find((g) => g.productId === productId) ?? null;
  },

  /** The Review written about one order line, as its writer sees it: the latest that wasn't deleted. Server-only: it carries the writer and order line, so pass it through toPublicReview before it reaches anyone else. */
  async getLineReview(orderId: string, lineKey: string): Promise<Review | null> {
    return reviews.findLast((r) => r.orderId === orderId && r.lineKey === lineKey) ?? null;
  },

  /** A member's new Review, pending Review Moderation. The caller has checked the line may be reviewed. */
  async createReview(input: Omit<Review, 'id' | 'createdAt' | 'status' | 'source' | 'marketplaceHelpfulCount' | 'helpfulVoteCount' | 'reason'>): Promise<Review> {
    const review: Review = {
      ...input, id: `r-${crypto.randomUUID()}`, createdAt: new Date().toISOString(),
      status: 'pending', source: 'vivimoon', marketplaceHelpfulCount: 0, helpfulVoteCount: 0,
    };
    reviews.push(pendingUntil(review, Date.now() + AUTO_APPROVE_MS));
    return review;
  },

  /** Deletes the member's own Review; false when there is none by that id that they wrote. */
  async deleteReview(id: string, userId: string): Promise<boolean> {
    const index = reviews.findIndex((r) => r.id === id && r.authorUserId === userId);
    if (index === -1) return false;
    reviews.splice(index, 1);
    return true;
  },

  /** Keeps one uploaded photo or video for a Review the member is writing (#228), and says where it's served. */
  async saveReviewMedia(userId: string, type: ReviewMediaRef['type'], contentType: string, bytes: Uint8Array): Promise<ReviewMediaRef | null> {
    // Null once the member holds MEDIA_PER_MEMBER files, so one account can't fill the store.
    if ([...reviewMedia.values()].filter((m) => m.userId === userId).length >= MEDIA_PER_MEMBER) return null;
    const id = `m-${crypto.randomUUID()}`;
    reviewMedia.set(id, { userId, type, contentType, bytes });
    return { id, type, url: `/api/reviews/media/${id}` };
  },

  /** An uploaded file by its reference, with who uploaded it; null when there's none. */
  async getReviewMedia(id: string): Promise<StoredMedia | null> {
    return reviewMedia.get(id) ?? null;
  },

  /** Whether an uploaded file belongs to an approved Review, so anyone may see it; until then only its uploader may. */
  async isReviewMediaPublic(id: string): Promise<boolean> {
    const url = `/api/reviews/media/${id}`;
    return reviews.some((r) => r.status === 'approved' && r.media.some((m) => m.url === url));
  },

  /**
   * Finds a variant by id across the whole catalogue, and the product it
   * belongs to. This is the server-side price lookup pricing/mock.ts uses —
   * variant ids are asserted globally unique in tests/contract/fixtures.test.ts.
   */
  async getVariantById(id: string): Promise<{ product: CatalogItem; variant: Variant } | null> {
    for (const product of [...products, ...accessories]) {
      const variant = product.variants.find((v) => v.id === id);
      if (variant) return { product, variant };
    }
    return null;
  },
};

export type Catalog = typeof mockCatalog;

// Review Moderation in the mock: the seed list is the store, mutated in place so every read above sees writes.
const seedReviews = structuredClone(reviews);
const AUTO_APPROVE_MS = 60_000;
// shortcut: uploads live in memory and are never evicted, fine for a mock; real storage is Vivimoon's backend.
type StoredMedia = { userId: string; type: ReviewMediaRef['type']; contentType: string; bytes: Uint8Array };
const reviewMedia = new Map<string, StoredMedia>();
// shortcut: a flat per-member cap and no eviction of files never attached; the real backend should expire unattached uploads.
const MEDIA_PER_MEMBER = 30;

/** Test helper: restores the seeded Reviews. */
export function resetMockReviewsState(): void {
  reviewMedia.clear();
  reviews.splice(0, reviews.length, ...structuredClone(seedReviews));
}

/** Test-only hook standing in for the upstream moderation queue: approves or rejects at once. */
export function moderateReview(id: string, status: 'approved' | 'rejected', reason?: string): void {
  const review = reviews.find((r) => r.id === id);
  if (!review) throw new Error(`No review ${id}`);
  Object.assign(review, { status, reason: status === 'rejected' ? reason : undefined });
}

/**
 * A new Review reads as approved once `at` passes, evaluated on read since the mock has no scheduler.
 * A status set explicitly (the moderation hook) sticks. Seeded pending Reviews have no clock and stay pending.
 */
function pendingUntil(review: Review, at: number): Review {
  let status: Review['status'] = 'pending';
  return Object.defineProperty(review, 'status', {
    get: () => (status === 'pending' && Date.now() >= at ? 'approved' : status),
    set: (next: Review['status']) => { status = next; },
    enumerable: true, configurable: true,
  });
}

/**
 * Cards read a lens's stored rating and count; approved Reviews tied to an order line add to them (#224,
 * story 34). The seeded approved Reviews have none, so they're already in the stored numbers.
 */
function withWrittenReviews(product: Product): Product {
  const written = reviews.filter((r) => r.productId === product.id && r.orderId && r.status === 'approved');
  if (written.length === 0) return product;
  const reviewCount = product.reviewCount + written.length;
  const rating = (product.rating * product.reviewCount + written.reduce((sum, r) => sum + r.rating, 0)) / reviewCount;
  return { ...product, reviewCount, rating };
}
