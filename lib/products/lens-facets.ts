import type { Locale } from '@/lib/i18n/config';
import type { ReplacementSchedule } from '@/lib/api/schemas/catalog';
import { replacementScheduleSchema } from '@/lib/api/schemas/catalog';
import { LENS_ENTRIES, type LensEntry, type LensEntryId } from './lens-entries';
import { ACCESSORY_CATEGORIES, type AccessoryCategoryId } from './accessory-categories';
import { listingHref, toggleValue, type SetKey } from './listing-url';

/**
 * A Lens Facet is one group the Sản phẩm menu offers for browsing the catalog (GLOSSARY.md).
 *
 * The Lens Facets are data rather than markup because two surfaces render them, the desktop
 * panel and the mobile menu, and a shopper must be offered the same Lens Facets either way.
 * Which values exist is the backend's (ADR-0034, `docs/backend-expectations.md`, "Site
 * shell"); this list is the stand-in that returns the drawn ones.
 */
export type FacetId = 'color' | 'expiry' | 'diameter' | 'accessories';

/** An inclusive millimetre range. `id` is the query value the catalog parses. */
export type DiameterBucket = { id: string; min: number; max: number };

/**
 * The ranges as drawn. They overlap at 13.5 and 14.0 on purpose: the storefront does not
 * correct them, and which range holds such a lens is the backend's (spec #326).
 */
export const DIAMETER_BUCKETS: DiameterBucket[] = [
  { id: '13.0-13.5', min: 13.0, max: 13.5 },
  { id: '13.5-14.0', min: 13.5, max: 14.0 },
  { id: '14.0-14.5', min: 14.0, max: 14.5 },
];

/**
 * The two Dòng lens values the collection filter offers, against the two materials the
 * catalog carries. Chất liệu left the menu (spec #326); filters, cards and line titles
 * still read these.
 *
 * This mapping is a claim about Vivimoon's own products rather than something derivable
 * from the catalog. If these labels are ever meant as benefit claims spanning both
 * materials rather than aliases for them, the collection filter needs a different query and this
 * decision should be revisited.
 */
export const MATERIAL_VALUES = [
  { id: 'moisture', material: 'Hydrogel' },
  { id: 'breathable', material: 'Silicone Hydrogel' },
] as const;

/** A lens's Dòng lens, read off its material; undefined for a material no line covers. */
export const lensLineOf = (material: string | undefined) => MATERIAL_VALUES.find((m) => m.material === material)?.id;

/** The one filter a lens value applies to the product list: a Listing set key and its value. */
export type ListingFilter = { key: SetKey; value: string };

/**
 * One value under a Lens Facet. A lens value carries the one filter it applies; a colour also
 * carries its entry for the swatches; Phụ kiện opens the accessory page instead.
 */
export type FacetValue =
  | { kind: 'colour'; id: LensEntryId; filter: ListingFilter; entry: LensEntry }
  | { kind: 'expiry'; id: ReplacementSchedule; filter: ListingFilter }
  | { kind: 'diameter'; id: string; filter: ListingFilter; bucket: DiameterBucket }
  | { kind: 'accessory'; id: AccessoryCategoryId };

export type LensFacet = { id: FacetId; values: FacetValue[] };

/** A Lens Facet is a way in, not a selection, so it opens the whole catalog. */
export const FACET_COLLECTION = 'all-lenses';

/** The drawn order: Màu sắc, Hạn sử dụng, Đường kính (GDIA), Phụ kiện. */
export const LENS_FACETS: LensFacet[] = [
  {
    id: 'color',
    // The Color Families and Không màu, reused from `LENS_ENTRIES` so the menu and Home agree.
    // Không màu selects the trong suốt Product Line by the absence of a colour (GLOSSARY.md).
    values: LENS_ENTRIES.map((entry) => ({
      kind: 'colour',
      id: entry.id,
      entry,
      filter: entry.kind === 'colour'
        ? { key: 'color', value: entry.colors.join(',') }
        : { key: 'productLine', value: entry.productLine },
    })),
  },
  {
    id: 'expiry',
    values: replacementScheduleSchema.options.map((id) => ({ kind: 'expiry', id, filter: { key: 'replacement', value: id } })),
  },
  {
    id: 'diameter',
    values: DIAMETER_BUCKETS.map((bucket) => ({ kind: 'diameter', id: bucket.id, bucket, filter: { key: 'diameter', value: bucket.id } })),
  },
  {
    id: 'accessories',
    values: ACCESSORY_CATEGORIES.map((id) => ({ kind: 'accessory', id })),
  },
];

/** The page a value opens: the product list with its one filter on, or the accessory page with its category. */
export function facetValueHref(value: FacetValue, locale: Locale): string {
  // A `switch` with a `never` default, so a new kind cannot fall through to a plausible but wrong page.
  switch (value.kind) {
    case 'colour':
    case 'expiry':
    case 'diameter':
      // Built through the Listing's own URL rules, so the menu cannot write a filter the list reads differently.
      return listingHref(facetHref(locale), toggleValue(new URLSearchParams(), value.filter.key, value.filter.value));
    case 'accessory': return `/${locale}/collection/accessories?category=${value.id}`;
    default: {
      const unhandled: never = value;
      return unhandled;
    }
  }
}

/** Where a Lens Facet's name leads: the unfiltered product list. */
export function facetHref(locale: Locale): string {
  return `/${locale}/collection/${FACET_COLLECTION}`;
}

/**
 * How a bucket reads to a shopper. Derived from the range rather than stored beside it,
 * because a label and a filter that can disagree eventually do — and these are numbers
 * rather than copy, so there is nothing here to translate. This is the product list's form
 * (`14.3 - 14.5mm`); the menu draws its own (`facet-value.tsx`).
 *
 * A single-width bucket says one number, as in `14.0mm`.
 */
export function diameterBucketLabel(bucket: DiameterBucket): string {
  return bucket.min === bucket.max
    ? `${bucket.min.toFixed(1)}mm`
    : `${bucket.min} - ${bucket.max}mm`;
}

/**
 * Every href the Sản phẩm menu can offer: the unfiltered list every Lens Facet's name opens,
 * and one per value. The nav destination guard walks this so that a link pointing at a route
 * nobody built fails the build rather than 404ing in production (#87).
 */
export function facetHrefs(locale: Locale): string[] {
  return [facetHref(locale), ...LENS_FACETS.flatMap((facet) => facet.values.map((value) => facetValueHref(value, locale)))];
}

/**
 * The same destinations as paths, with the filter stripped off. Sản phẩm marks itself
 * current while a shopper is inside any of them, and a shopper is just as inside
 * `…/all-lenses` arriving by one value as by another, so the query is not part of the question.
 */
export function facetDestinations(locale: Locale): string[] {
  return [...new Set(facetHrefs(locale).map((href) => href.split(/[?#]/, 1)[0]))];
}
