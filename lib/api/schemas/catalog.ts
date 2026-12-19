import { z } from 'zod';
import { EYE_ENLARGEMENT_BANDS } from '@/lib/products/eye-enlargement';
import { distinctColorVariants } from '@/lib/products/variant-colors';
import { ACCESSORY_CATEGORIES } from '@/lib/products/accessory-categories';
import { localizedTextSchema } from './editorial';
import { defaultRxSchema, type DefaultRx } from './rx';

/**
 * Vivimoon's own three-way category split — trong suốt (clear), có màu
 * (colored), vân nhũ (glitter-textured colored). Carries no signal about
 * prescription complexity: the Rx rules own their own vocabulary (ADR-0010).
 */
export const productLineSchema = z.enum(['trongSuot', 'coMau', 'vanNhu']);
export const replacementScheduleSchema = z.enum(['daily', 'monthly', 'threeMonth', 'sixMonth']);
export const productBadgeSchema = z.enum(['new', 'bestseller', 'sale']);
export const currencySchema = z.enum(['VND', 'USD']);
export const reviewSourceSchema = z.enum(['shopee', 'tiktok', 'vivimoon']);
/** Phong cách makeup a lens suits — the sidebar's chips (Figma PLP 55:2). */
export const makeupStyleSchema = z.enum(['natural', 'pink', 'orange', 'smoky']);
/**
 * Vivimoon's named product series — the sidebar's "Bộ sưu tập". Called a series in code
 * because a Collection is already the curated product list a `/collection/<slug>` shows.
 */
export const lensSeriesSchema = z.enum(['lenspresso', 'eyeconic', 'clear']);
/** Dịp sử dụng — occasions a lens is merchandised for: the drawn four, Hằng ngày, Kỷ yếu, Dự tiệc, Cô dâu (spec #365). */
export const occasionSchema = z.enum(['daily', 'graduation', 'party', 'wedding']);

/** The "Xem lens với tone makeup gợi ý" chips — labels live in the dictionary. */
export const makeupToneSchema = z.enum(['peach', 'terracotta', 'warmNude', 'sunlight', 'indoor']);

/**
 * "Độ thoải mái khi đeo". Water content is not repeated here: it is already
 * `specs.waterContent`, and two copies of one number drift.
 */
export const comfortSchema = z.object({
  wearHours: z.number().int().positive(),
  sensitiveEyes: z.boolean(),
});

/** One VIVIMOON TV clip of this product (GLOSSARY.md). `url` is where it plays. */
export const productVideoSchema = z.object({
  id: z.string(),
  title: localizedTextSchema,
  poster: z.string(),
  url: z.string().url(),
  views: z.number().int().nonnegative(),
});

export const productSpecsSchema = z.object({
  material: z.string(),
  waterContent: z.string(),
  baseCurve: z.string(),
  diameter: z.string(),
  // The colored/graphic-zone diameter, distinct from total `diameter` — what
  // actually drives the visual enlargement effect (ADR-0011). Absent for any
  // lens with no colored zone, i.e. a `trongSuot` product.
  graphicDiameter: z.string().optional(),
  origin: z.string(),
});

export const variantSchema = z.object({
  id: z.string(),
  sku: z.string(),
  color: z.string().optional(),
  colorLabel: z.string().optional(),
  // Whole-currency units: VND has no minor unit, USD is stored as whole dollars.
  price: z.number().int().nonnegative(),
  compareAtPrice: z.number().int().nonnegative().optional(),
  currency: currencySchema,
  stock: z.number().int().nonnegative(),
  // An accessory variant's option value, e.g. '120ml' (Product Kind). Lenses use color instead.
  label: z.string().optional(),
}).superRefine((v, ctx) => {
  // CartLine.color is built from colorLabel (add-to-cart.tsx), not color —
  // if only color were set, the cart line would silently lose its color.
  // Falsy (not just `undefined`) so an empty-string value counts as absent,
  // matching distinctColorVariants' truthy filter.
  if (Boolean(v.color) !== Boolean(v.colorLabel)) {
    ctx.addIssue({
      code: 'custom',
      message: 'color and colorLabel must both be present or both be absent',
      // Points at whichever field is actually missing.
      path: [v.color ? 'colorLabel' : 'color'],
    });
  }
});

/** Lens or accessory (GLOSSARY.md "Product Kind"). Only lenses are listed, take an Rx or a Purchase Unit. */
export const productKindSchema = z.enum(['lens', 'accessory']);

export const productSchema = z.object({
  // Absent reads as a lens: every product before Product Kind was one.
  kind: z.literal('lens').optional(),
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  brandId: z.string(),
  brandName: z.string(),
  productLine: productLineSchema,
  replacement: replacementScheduleSchema,
  description: z.string(),
  images: z.array(z.string()).min(1),
  badges: z.array(productBadgeSchema),
  /** The one badge the product card shows, chosen by the backend; absent shows none (spec #365). */
  cardBadge: productBadgeSchema.optional(),
  /** The card's discount pill ("-28%"), worked out by the backend; absent shows none (spec #365). */
  discountPercent: z.number().int().min(1).max(99).optional(),
  specs: productSpecsSchema,
  // Whether the PDP prompts for a prescription. Cosmetic lenses sold plano-only
  // do not. Defaults to true: correction is the norm, so a fixture opts OUT.
  requiresRx: z.boolean().default(true),
  /** The sph powers this lens is stocked in, both ends inclusive — what the "Độ của bạn" filter matches (#196). */
  sphRange: z.object({ min: z.number(), max: z.number() }).optional(),
  variants: z.array(variantSchema).min(1),
  rating: z.number().min(0).max(5),
  reviewCount: z.number().int().nonnegative(),
  /** The card's picture for each Listing view; a view with none falls back to the lens's first picture (spec #365). */
  cardImages: z.object({ closeUp: z.string(), eye: z.string(), face: z.string() }).partial().optional(),
  // Merchandising data the collection sidebar filters and the cards show (#194), and the PDP (#199).
  // All optional: a lens without them is simply never matched by that facet.
  subtitle: z.string().optional(),
  soldCount: z.number().int().nonnegative().optional(),
  makeupStyles: z.array(makeupStyleSchema).optional(),
  series: z.array(lensSeriesSchema).optional(),
  occasions: z.array(occasionSchema).optional(),
  comfort: comfortSchema.optional(),
  videos: z.array(productVideoSchema).optional(),
  makeupTones: z.array(z.object({ tone: makeupToneSchema, image: z.string() })).optional(),
  /** "Trả lời nhanh cho người mới". */
  faq: z.array(z.object({ question: localizedTextSchema, answer: localizedTextSchema })).optional(),
  /**
   * "Mua kèm tiết kiệm hơn" (GLOSSARY.md "Bundle"): accessory product ids and the
   * combo price, which counts the lens as a pair (1 đôi). Provisional numbers.
   */
  bundle: z.object({
    accessoryIds: z.array(z.string()).min(1),
    price: z.number().int().nonnegative(),
  }).optional(),
}).superRefine((p, ctx) => {
  // Now that packSize is gone, color is the only thing VariantSelector uses to
  // pick a variant — enforcing these here (construction/validation boundary)
  // means every consumer (compare, spec table, cart) can trust the invariant
  // instead of each re-deriving or silently mishandling bad data.
  // Reuses distinctColorVariants' own (truthy) definition of "has a color"
  // rather than a second, independent dedup, so the two can't diverge.
  const coloredVariants = p.variants.filter((v) => v.color);
  if (distinctColorVariants(p.variants).length !== coloredVariants.length) {
    ctx.addIssue({
      code: 'custom',
      // A repeated color would make the second variant unreachable in the UI
      // — there is no other selector left to disambiguate it.
      message: 'variants must not repeat the same color',
      path: ['variants'],
    });
  }
  const hasColorlessVariant = p.variants.some((v) => !v.color);
  if (hasColorlessVariant && p.variants.length > 1) {
    ctx.addIssue({
      code: 'custom',
      // A colorless variant can't be disambiguated from any other variant by
      // the UI, so it must be the product's only one.
      message: 'a colorless variant must be the product’s only variant',
      path: ['variants'],
    });
  }
  // graphicDiameter tracks the colored zone exactly: present iff the product
  // has one. Enforced in both directions here so every consumer can rely on
  // it rather than each guessing or guarding separately. Both coMau and
  // vanNhu have a colored zone; only trongSuot has none.
  const hasColoredZone = p.productLine !== 'trongSuot';
  if (hasColoredZone && !p.specs.graphicDiameter) {
    ctx.addIssue({
      code: 'custom',
      // eyeEnlargementBand(undefined) bands 'natural', which is correct for a
      // colorless lens (ADR-0011) but wrong for a colored product that's
      // simply missing data.
      message: 'a colored product must specify specs.graphicDiameter',
      path: ['specs', 'graphicDiameter'],
    });
  }
  if (!hasColoredZone && p.specs.graphicDiameter) {
    ctx.addIssue({
      code: 'custom',
      // A stray value on a clear lens would otherwise band it as enlarging in
      // the comparison matrix and render a "Graphic diameter" spec row for a
      // lens that has no colored zone at all.
      message: 'a clear product must not specify specs.graphicDiameter',
      path: ['specs', 'graphicDiameter'],
    });
  }
});

/** What an accessory's variants vary by — the label its option picker shows. */
export const accessoryOptionSchema = z.enum(['volume', 'type']);

/**
 * An accessory (Product Kind): its own variants, no Rx, no Purchase Unit, no
 * Product Line. Never listed and no detail page — sold from the cart, the mini
 * cart and Bundles, or given as a Gift.
 */
export const accessorySchema = z.object({
  kind: z.literal('accessory'),
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  brandName: z.string(),
  images: z.array(z.string()).min(1),
  requiresRx: z.literal(false),
  option: accessoryOptionSchema,
  variants: z.array(variantSchema).min(1),
  // Only ever given as a Gift, never sold on its own.
  giftOnly: z.boolean().optional(),
  // What is in it, shown under a Gift line ("Khăn ướt làm sạch · sticker ghi hạn · …").
  description: z.string().optional(),
}).superRefine((a, ctx) => {
  if (a.variants.some((v) => !v.label || v.color)) {
    ctx.addIssue({ code: 'custom', message: 'an accessory variant carries a label and no color', path: ['variants'] });
  }
});

/** A Collection carries its title, in both languages, and its banner picture (spec #365). */
export const collectionSchema = z.object({
  slug: z.string(),
  title: localizedTextSchema,
  description: z.string().optional(),
  bannerImage: z.string(),
  productIds: z.array(z.string()),
});

/** Who the reviewer is as a wearer — the PDP's review filter tabs. */
export const reviewTagSchema = z.enum(['sensitiveEyes', 'allDay', 'beginner', 'myopic']);

const subRatingSchema = z.number().min(1).max(5);

export const reviewSchema = z.object({
  id: z.string(),
  productId: z.string(),
  author: z.string(),
  rating: z.number().min(0).max(5),
  title: z.string().optional(),
  body: z.string(),
  createdAt: z.string(),
  // Free text, as the marketplace shows it ("Sandkiss 1 tháng") — not a variant id.
  variantLabel: z.string().optional(),
  tags: z.array(reviewTagSchema).default([]),
  // A video's `poster` is its thumbnail; without one the tile shows only the play mark.
  media: z.array(z.object({
    type: z.enum(['image', 'video']),
    url: z.string(),
    poster: z.string().optional(),
  })).default([]),
  // Each one optional: a member may rate some and skip the rest.
  subRatings: z.object({
    comfort: subRatingSchema.optional(),
    colorMatch: subRatingSchema.optional(),
    easeOfWear: subRatingSchema.optional(),
  }).optional(),
  // Shown as their sum. The marketplace's own count is a Mirrored Review's only; votes are Vivimoon's Helpful Votes.
  marketplaceHelpfulCount: z.number().int().nonnegative().default(0),
  helpfulVoteCount: z.number().int().nonnegative().default(0),
  // Review Moderation: only approved Reviews are public. Defaults to pending so an unlabelled Review never shows.
  status: z.enum(['pending', 'approved', 'rejected']).default('pending'),
  reason: z.string().optional(),
  // The order line a Review written on Vivimoon is about. Server-only, like `authorUserId`.
  orderId: z.string().optional(),
  lineKey: z.string().optional(),
  // Reviews are mirrored from marketplace listings; provenance drives the badge.
  source: reviewSourceSchema.default('vivimoon'),
  sourceUrl: z.string().url().optional(),
  // The writer's account, for a Review written on Vivimoon. Server-only: public reads strip it.
  authorUserId: z.string().optional(),
  // Per-viewer flags, present only when the reader is signed in.
  isOwn: z.boolean().optional(),
  hasVoted: z.boolean().optional(),
});

/** `GET /api/products/:slug/reviews` query — both filters optional, and they combine. */
export const reviewFilterSchema = z.object({
  tag: reviewTagSchema.optional(),
  hasMedia: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
});

const MB = 1024 * 1024;
/** What a Review may carry (#228), checked by the browser for a quick message and by the upload route as the rule. */
export const REVIEW_MEDIA_LIMITS = {
  image: { types: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: 5 * MB, maxCount: 5 },
  video: { types: ['video/mp4'], maxBytes: 50 * MB, maxCount: 1, maxSeconds: 30 },
} as const;

/** What a Review's text may be, checked by the form for a quick message and by the create route as the rule. */
export const REVIEW_TEXT_LIMITS = { bodyMin: 20, bodyMax: 1000, titleMax: 120, maxTags: 3 } as const;

/** `POST /api/orders/:id/reviews`: a member's Review of one line of their order. */
export const reviewCreateSchema = z.object({
  lineKey: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  subRatings: reviewSchema.shape.subRatings,
  tags: z.array(reviewTagSchema).max(REVIEW_TEXT_LIMITS.maxTags).refine((t) => new Set(t).size === t.length, 'tags must not repeat').default([]),
  title: z.string().trim().max(REVIEW_TEXT_LIMITS.titleMax).optional().transform((v) => v || undefined),
  body: z.string().trim().min(REVIEW_TEXT_LIMITS.bodyMin).max(REVIEW_TEXT_LIMITS.bodyMax),
  // References `POST /api/reviews/media` returned; the route checks they're the writer's and within the limits.
  media: z.array(z.string()).max(REVIEW_MEDIA_LIMITS.image.maxCount + REVIEW_MEDIA_LIMITS.video.maxCount).refine((m) => new Set(m).size === m.length, 'media must not repeat').default([]),
});

/** What the upload route returns: the reference a Review's create call takes, and where the file is served. */
export type ReviewMediaRef = { id: string; type: 'image' | 'video'; url: string };

/** A line's Review as its writer sees it on the order detail; `none` means the line can be reviewed. */
export const lineReviewSchema = z.object({
  status: z.enum(['none', 'pending', 'approved', 'rejected']),
  reviewId: z.string().optional(),
  reason: z.string().optional(),
  productSlug: z.string(),
});

/** `GET /api/products/:slug/reviews/eligibility`: one order line the member may review, as the product page's picker shows it. */
export const eligibleLineSchema = z.object({
  orderId: z.string(),
  orderCode: z.string(),
  placedAt: z.string(),
  lineKey: z.string(),
  variantLabel: z.string(),
});

// Comparison (spec §4 endpoint, §10 feature note). Request is capped at 4
// products — the same cap `useCompareStore` enforces client-side; enforced
// again here since the store cap is not a guarantee about the request body.
export const compareRequestSchema = z.object({
  productIds: z.array(z.string()).min(1).max(4),
});

// `eyeEnlargement` is computed by `eyeEnlargementBand()` at request time —
// see lib/products/eye-enlargement.ts. It is never stored on `ProductSpecs`.
export const comparisonRowSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  image: z.string(),
  color: z.string().optional(),
  colorLabel: z.string().optional(),
  diameter: z.string(),
  eyeEnlargement: z.enum(EYE_ENLARGEMENT_BANDS),
  // Expiry is the existing replacement schedule under its shopper-facing name,
  // not a new field. This shape is the app's own derived response and mirrors
  // nothing external, so unlike `Product.replacement` it is free to be renamed
  // with the vocabulary (ADR-0017).
  expiry: replacementScheduleSchema,
  price: z.number().int().nonnegative(),
  currency: currencySchema,
});

export const comparisonMatrixSchema = z.object({
  products: z.array(comparisonRowSchema),
});

// Lens Viewer (spec §10, §11). Image = a URL string, same shape as
// `Product.images`. `byEyeColor` is keyed by the model's natural eye color
// in the demo photo (e.g. "brown"), not the lens's own color variant.
export const lensGalleryContextsSchema = z.object({
  eye: z.array(z.string()),
  face: z.array(z.string()),
  withMakeup: z.array(z.string()),
  withoutMakeup: z.array(z.string()),
  byEyeColor: z.record(z.string(), z.array(z.string())),
  // "Cận mắt" and "Dưới nắng" (#199). Optional so an older gallery entry stays valid.
  closeUp: z.array(z.string()).optional(),
  sunlight: z.array(z.string()).optional(),
});

export const lensGallerySchema = z.object({
  productId: z.string(),
  contexts: lensGalleryContextsSchema,
});

const blankToUndefined = <T extends z.ZodTypeAny>(inner: T) =>
  z.preprocess((v) => (v === '' || v === null ? undefined : v), inner.optional());

/** The width a lens states, as a number — `'14.2mm'` is 14.2. */
export function diameterMm(spec: string): number | null {
  const mm = Number.parseFloat(spec);
  return Number.isNaN(mm) ? null : mm;
}

/**
 * The Listing's eight filter groups (spec #365), in the order the column draws them. Each id is
 * also the address param that holds the group's picked option ids. Which options a group has is
 * the backend's: the Listing read returns them.
 */
export const FILTER_GROUP_IDS = [
  'material', 'color', 'replacement', 'diameter', 'makeupStyle', 'series', 'occasion', 'price',
] as const;
export const filterGroupIdSchema = z.enum(FILTER_GROUP_IDS);

/** The Listing's sorts, `default` first. What each orders by is the backend's (ADR-0036). */
export const LISTING_SORTS = ['default', 'bestselling', 'newest', 'price-asc', 'price-desc', 'discount'] as const;
export const listingSortSchema = z.enum(LISTING_SORTS);

/** One page of the Listing: the read serves this many lenses and the pagination counts pages by it. */
export const LISTING_PAGE_SIZE = 8;

/** One option of a filter group: the API's id and label; Dòng lens adds a description line, Màu sắc a lens picture. */
export const filterOptionSchema = z.object({
  id: z.string().min(1).refine((id) => !id.includes(','), 'an option id holds no comma: the address separates ids with one'),
  label: localizedTextSchema,
  description: localizedTextSchema.optional(),
  image: z.string().optional(),
});

export const filterGroupSchema = z.object({
  id: filterGroupIdSchema,
  options: z.array(filterOptionSchema),
}).superRefine((group, ctx) => {
  group.options.forEach((option, i) => {
    // The column draws a description under each Dòng lens and a picture in each colour chip, and nothing elsewhere.
    if ((group.id === 'material') !== (option.description !== undefined)) {
      ctx.addIssue({ code: 'custom', message: 'a Dòng lens option, and only one, carries a description', path: ['options', i, 'description'] });
    }
    if ((group.id === 'color') !== (option.image !== undefined)) {
      ctx.addIssue({ code: 'custom', message: 'a Màu sắc option, and only one, carries a lens picture', path: ['options', i, 'image'] });
    }
  });
});

/** The Listing read's answer: one page of lenses, the total, the filter groups and the powers the dropdowns offer. */
export const listingSchema = z.object({
  collection: collectionSchema,
  products: z.array(productSchema).max(LISTING_PAGE_SIZE),
  total: z.number().int().nonnegative(),
  /** The page served: a page past the end is answered with the last one. */
  page: z.number().int().positive(),
  groups: z.array(filterGroupSchema).length(FILTER_GROUP_IDS.length),
  /** The myopia powers a Default Rx may be chosen from, as negative sph; 0 is always offered besides. */
  powers: z.array(z.number().negative()),
});

/** A menu value that opens the product list with one option of one filter group on, as a Products Home tile does. */
const menuLensValueSchema = <G extends 'color' | 'replacement' | 'diameter'>(group: G) => z.object({
  label: localizedTextSchema,
  filter: z.object({ group: z.literal(group), option: filterOptionSchema.shape.id }),
});

/**
 * The header's product menu read (spec #365): four groups in the drawn order, each with its values
 * in order. The three lens groups are built from the Listing read's filter groups; a colour also
 * carries its swatch picture. Phụ kiện's values open the accessory page with their category.
 */
export const productMenuSchema = z.object({
  groups: z.tuple([
    z.object({ id: z.literal('color'), values: z.array(menuLensValueSchema('color').extend({ swatch: z.string().min(1) })) }),
    z.object({ id: z.literal('expiry'), values: z.array(menuLensValueSchema('replacement')) }),
    z.object({ id: z.literal('diameter'), values: z.array(menuLensValueSchema('diameter')) }),
    z.object({ id: z.literal('accessories'), values: z.array(z.object({ label: localizedTextSchema, category: z.enum(ACCESSORY_CATEGORIES) })) }),
  ]),
});

/**
 * The "Độ của bạn" filter's `rx=L,R`: a Default Rx, left eye first. One parser owns the
 * shape so the schema that accepts the URL and the catalog that applies it agree.
 */
export function parseRxPair(value: string): DefaultRx | null {
  const [left, right, ...rest] = value.split(',');
  if (rest.length || !left || !right) return null;
  const parsed = defaultRxSchema.safeParse({ left: Number(left), right: Number(right) });
  return parsed.success ? parsed.data : null;
}

/** Option ids are the API's, so a set param is any comma-separated ids; an id the read does not list matches nothing. */
const optionIds = z.string();

/** Parses raw URL search params, so pages can hand `searchParams` straight in. */
export const productQuerySchema = z.object({
  /** Dòng lens holds one id. */
  material: blankToUndefined(z.string().refine((v) => !v.includes(','), 'material holds one Dòng lens id')),
  color: blankToUndefined(optionIds),
  replacement: blankToUndefined(optionIds),
  diameter: blankToUndefined(optionIds),
  makeupStyle: blankToUndefined(optionIds),
  series: blankToUndefined(optionIds),
  occasion: blankToUndefined(optionIds),
  price: blankToUndefined(optionIds),
  /** A Default Rx as `L,R` (#196). */
  rx: blankToUndefined(z.string().refine((v) => parseRxPair(v) !== null, 'rx must be a left and a right sph, like -2.5,-3')),
  /** A Search's typed words (#259): only the lenses that match every one of them. */
  q: blankToUndefined(z.string().trim().min(1).max(80)),
  sort: blankToUndefined(listingSortSchema),
  /** A page number from 1; written as digits only. */
  page: blankToUndefined(z.string().regex(/^[1-9]\d*$/, 'page must be a whole number from 1').transform(Number)),
});

/**
 * Parses raw URL search params per-field, keeping every field that is
 * individually valid and dropping only the ones that aren't.
 *
 * `productQuerySchema.safeParse` is all-or-nothing: a single bad param (e.g.
 * an unrecognized `sort` value) fails the whole object, discarding otherwise
 * valid filters like `productLine`. That's correct for API route handlers, which
 * need to reject bad input and answer HTTP 400 naming the invalid field —
 * they should keep using `productQuerySchema` directly. Pages rendering a
 * user-facing URL should instead degrade gracefully per-field, so this is a
 * separate, additive entry point rather than a change to `productQuerySchema`.
 */
export function parseProductQueryLoose(input: Record<string, unknown>): ProductQuery {
  const kept: Record<string, unknown> = {};
  for (const [key, fieldSchema] of Object.entries(productQuerySchema.shape)) {
    if (fieldSchema.safeParse(input[key]).success) kept[key] = input[key];
  }
  return productQuerySchema.parse(kept);
}

export type ProductLine = z.infer<typeof productLineSchema>;
export type ReplacementSchedule = z.infer<typeof replacementScheduleSchema>;
export type ProductBadge = z.infer<typeof productBadgeSchema>;
export type Currency = z.infer<typeof currencySchema>;
export type ReviewSource = z.infer<typeof reviewSourceSchema>;
export type MakeupStyle = z.infer<typeof makeupStyleSchema>;
export type LensSeries = z.infer<typeof lensSeriesSchema>;
export type Occasion = z.infer<typeof occasionSchema>;
export type ProductSpecs = z.infer<typeof productSpecsSchema>;
export type Variant = z.infer<typeof variantSchema>;
export type Product = z.infer<typeof productSchema>;
export type Accessory = z.infer<typeof accessorySchema>;
/** Anything the catalogue can price: a lens or an accessory. */
export type CatalogItem = Product | Accessory;
export type Collection = z.infer<typeof collectionSchema>;
export type Review = z.infer<typeof reviewSchema>;
export type ReviewTag = z.infer<typeof reviewTagSchema>;
export type ReviewFilter = z.infer<typeof reviewFilterSchema>;
export type ReviewCreate = z.infer<typeof reviewCreateSchema>;
export type LineReview = z.infer<typeof lineReviewSchema>;
export type EligibleLine = z.infer<typeof eligibleLineSchema>;
export type ProductQuery = z.infer<typeof productQuerySchema>;
export type FilterGroupId = z.infer<typeof filterGroupIdSchema>;
export type FilterOption = z.infer<typeof filterOptionSchema>;
export type FilterGroup = z.infer<typeof filterGroupSchema>;
export type ListingSort = z.infer<typeof listingSortSchema>;
export type ListingAnswer = z.infer<typeof listingSchema>;
export type ProductMenu = z.infer<typeof productMenuSchema>;
export type ProductMenuGroup = ProductMenu['groups'][number];
export type CompareRequest = z.infer<typeof compareRequestSchema>;
export type ComparisonRow = z.infer<typeof comparisonRowSchema>;
export type ComparisonMatrix = z.infer<typeof comparisonMatrixSchema>;
export type LensGalleryContexts = z.infer<typeof lensGalleryContextsSchema>;
export type LensGallery = z.infer<typeof lensGallerySchema>;
export type MakeupTone = z.infer<typeof makeupToneSchema>;
export type ProductVideo = z.infer<typeof productVideoSchema>;
