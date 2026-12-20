import { z } from 'zod';
import { distinctColorVariants } from '@/lib/products/variant-colors';
import { ACCESSORY_CATEGORIES } from '@/lib/products/accessory-categories';
import { localizedTextSchema } from './editorial';
import { defaultRxSchema, lensPowerSchema, type DefaultRx } from './rx';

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

/**
 * "Độ thoải mái khi đeo". Water content is not repeated here: it is already
 * `specs.waterContent`, and two copies of one number drift.
 */
export const comfortSchema = z.object({
  wearHours: z.number().int().positive(),
  sensitiveEyes: z.boolean(),
});

/**
 * One VIVIMOON TV clip of this product (GLOSSARY.md). `url` is where it lives; `video` is the file its
 * card plays in place (spec #384, ADR 0041): without it the card shows its poster and no play control.
 */
export const productVideoSchema = z.object({
  id: z.string(),
  title: localizedTextSchema,
  poster: z.string(),
  url: z.string().url(),
  video: z.string().min(1).optional(),
  views: z.number().int().nonnegative(),
});

/** Ids that tell a list's items apart: a repeat would key two cards alike. */
const uniqueIds = <T extends { id: string }>(items: T[]) => new Set(items.map((item) => item.id)).size === items.length;

/** One of the description's three texts: an optional opening paragraph, then at least one line. */
const detailTextSchema = z.object({
  intro: localizedTextSchema.optional(),
  lines: z.array(z.object({ id: z.string(), text: localizedTextSchema })).min(1).refine(uniqueIds, 'description line ids repeat'),
});

/**
 * "Mô tả sản phẩm" (spec #384): the table's seven values, in the order the table shows them, the
 * three texts, and an optional picture for the desktop panel's white box, in both languages. The four
 * figures above the table are not here: they are `specs` and `comfort.wearHours`.
 */
export const productDetailsSchema = z.object({
  table: z.object({
    name: localizedTextSchema,
    powerRange: localizedTextSchema,
    material: localizedTextSchema,
    expiry: localizedTextSchema,
    color: localizedTextSchema,
    productLine: localizedTextSchema,
    origin: localizedTextSchema,
  }),
  texts: z.object({ features: detailTextSchema, choosingPower: detailTextSchema, useAndCare: detailTextSchema }),
  image: z.string().min(1).optional(),
});

export const productSpecsSchema = z.object({
  material: z.string(),
  waterContent: z.string(),
  baseCurve: z.string(),
  diameter: z.string(),
  // The colored/graphic-zone diameter, distinct from total `diameter`; the product
  // card shows it as GDIA. Absent for any lens with no colored zone, i.e. a
  // `trongSuot` product.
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
  /** The gallery, in order; a picture appears once, as its thumbnail keys on it. */
  images: z.array(z.string()).min(1).refine((images) => new Set(images).size === images.length, 'gallery pictures repeat'),
  badges: z.array(productBadgeSchema),
  /** The one badge the product card shows, chosen by the backend; absent shows none (spec #365). */
  cardBadge: productBadgeSchema.optional(),
  /** The card's discount pill ("-28%"), worked out by the backend; absent shows none (spec #365). */
  discountPercent: z.number().int().min(1).max(99).optional(),
  /** The card's price, the variant `discountPercent` describes, chosen by the backend; absent shows none (spec #365). */
  cardPrice: z.object({ price: z.number().int().nonnegative(), currency: currencySchema }).optional(),
  specs: productSpecsSchema,
  // Whether the PDP prompts for a prescription. Cosmetic lenses sold plano-only
  // do not. Defaults to true: correction is the norm, so a fixture opts OUT.
  requiresRx: z.boolean().default(true),
  /** The sph powers this lens is stocked in, both ends inclusive — what the "Độ của bạn" filter matches (#196). */
  sphRange: z.object({ min: z.number(), max: z.number() }).optional(),
  /**
   * The buy box's power chips, in order, one list for both eyes (spec #384): each power and whether it
   * can be bought now. Which ones can is the backend's; an absent list reads as none on offer.
   */
  powers: z.array(lensPowerSchema).default([]),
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
  /** "Tông make up gợi ý" (spec #384): each tone a card with its title, text and picture; absent or empty leaves the section out. */
  makeupTones: z.array(z.object({ id: z.string().min(1), title: localizedTextSchema, text: localizedTextSchema, image: z.string().min(1) }))
    .refine(uniqueIds, 'makeup tone ids repeat').optional(),
  /** "Đánh giá từ người mua" (spec #384): buyers' photos of the lens, in the backend's order; absent or empty leaves the section out. */
  buyerPhotos: z.array(z.object({ id: z.string().min(1), image: z.string().min(1) })).refine(uniqueIds, 'buyer photo ids repeat').optional(),
  /** The Gift Box (spec #384): what comes free with the lens, as a title, a picture and its items; absent shows none. */
  giftBox: z.object({
    title: localizedTextSchema,
    image: z.string().min(1),
    items: z.array(z.object({ id: z.string(), text: localizedTextSchema })).min(1).refine(uniqueIds, 'Gift Box item ids repeat'),
  }).optional(),
  /** "Mô tả sản phẩm"; absent leaves the section out. */
  details: productDetailsSchema.optional(),
  /** "Lens này có êm không?": the lens's questions, the first shown open. */
  faq: z.array(z.object({ id: z.string().min(1), question: localizedTextSchema, answer: localizedTextSchema }))
    .refine(uniqueIds, 'FAQ entry ids repeat').optional(),
  /**
   * "Mua kèm tiết kiệm hơn" (GLOSSARY.md "Bundle"): accessory product ids and the
   * combo price, which counts the lens as a pair (1 đôi). Provisional numbers.
   */
  bundle: z.object({
    accessoryIds: z.array(z.string()).min(1),
    price: z.number().int().nonnegative(),
  }).optional(),
}).superRefine((p, ctx) => {
  // Now that packSize is gone, color is the only thing that tells variants apart, so
  // enforcing these here (construction/validation boundary)
  // means every consumer (spec table, cart) can trust the invariant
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
  // One chip per power, keyed on it: a repeat would draw two chips that toggle together (spec #384).
  if (new Set(p.powers.map((x) => x.sph)).size !== p.powers.length) {
    ctx.addIssue({ code: 'custom', message: 'powers must not repeat an sph', path: ['powers'] });
  }
  // A product that takes no Rx draws no chips, so a list of powers on it would never be seen.
  if (!p.requiresRx && p.powers.length > 0) {
    ctx.addIssue({ code: 'custom', message: 'a product that takes no Rx carries no powers', path: ['powers'] });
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
      message: 'a colored product must specify specs.graphicDiameter',
      path: ['specs', 'graphicDiameter'],
    });
  }
  if (!hasColoredZone && p.specs.graphicDiameter) {
    ctx.addIssue({
      code: 'custom',
      // A stray value on a clear lens would otherwise band it as enlarging and render a
      // "Graphic diameter" spec row for a lens that has no colored zone at all.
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
  // Review Moderation: only approved Reviews count. Defaults to pending so an unlabelled Review never counts.
  status: z.enum(['pending', 'approved', 'rejected']).default('pending'),
  reason: z.string().optional(),
  // The order line a Review written on Vivimoon is about. Server-only, like `authorUserId`.
  orderId: z.string().optional(),
  lineKey: z.string().optional(),
  // Reviews are mirrored from marketplace listings; where each came from.
  source: reviewSourceSchema.default('vivimoon'),
  sourceUrl: z.string().url().optional(),
  // The writer's account, for a Review written on Vivimoon. Server-only.
  authorUserId: z.string().optional(),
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
  /** Only these lenses, as comma-separated product ids (spec #384). The collection and product list reads accept it too; Recently Viewed is its only caller. */
  ids: blankToUndefined(optionIds.refine((v) => v.split(',').length <= LISTING_PAGE_SIZE, `ids holds at most ${LISTING_PAGE_SIZE}: one page`)),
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
export type ReviewCreate = z.infer<typeof reviewCreateSchema>;
export type LineReview = z.infer<typeof lineReviewSchema>;
export type ProductQuery = z.infer<typeof productQuerySchema>;
export type FilterGroupId = z.infer<typeof filterGroupIdSchema>;
export type FilterOption = z.infer<typeof filterOptionSchema>;
export type FilterGroup = z.infer<typeof filterGroupSchema>;
export type ListingSort = z.infer<typeof listingSortSchema>;
export type ListingAnswer = z.infer<typeof listingSchema>;
export type ProductMenu = z.infer<typeof productMenuSchema>;
export type ProductMenuGroup = ProductMenu['groups'][number];
export type ProductVideo = z.infer<typeof productVideoSchema>;
