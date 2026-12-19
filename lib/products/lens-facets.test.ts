import { describe, it, expect } from 'vitest';
import {
  LENS_FACETS, DIAMETER_BUCKETS, MATERIAL_VALUES, facetHref, facetHrefs, facetValueHref, type FacetValue,
} from './lens-facets';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { LENS_ENTRIES } from './lens-entries';
import { ACCESSORY_CATEGORIES, isAccessoryCategory } from './accessory-categories';
import { replacementScheduleSchema, parseProductQueryLoose } from '@/lib/api/schemas/catalog';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { diameterMm } from '@/lib/api/schemas/catalog';
import { readListing } from './listing-url';

/**
 * This is where the menu's content is pinned. The desktop panel and the mobile menu that
 * render these are tested on interaction; what a shopper is offered (four Lens Facets in the
 * drawn order, each value opening one page) lives here, so the two cannot drift (spec #326).
 */
type LensValue = Exclude<FacetValue, { kind: 'accessory' }>;
const lensValues = LENS_FACETS.flatMap((facet) => facet.values).filter((v): v is LensValue => v.kind !== 'accessory');
const accessoryValues = LENS_FACETS.flatMap((facet) => facet.values).filter((v) => v.kind === 'accessory');

/** What a shopper gets after following a lens value, by the collection page's own path. */
async function follow(href: string) {
  const url = new URL(href, 'https://vivimoon.test');
  const collection = await mockCatalog.getCollection(url.pathname.split('/collection/')[1]);
  if (!collection) return null;

  const base = await mockCatalog.getProductsByIds(collection.productIds);
  const ids = new Set(base.map((p) => p.id));
  const filtered = await mockCatalog.listProducts(parseProductQueryLoose(Object.fromEntries(url.searchParams)));
  return filtered.filter((p) => ids.has(p.id));
}

describe('the Lens Facets', () => {
  it('offers four Lens Facets in the drawn order, Chất liệu not among them', () => {
    expect(LENS_FACETS.map((facet) => facet.id)).toEqual(['color', 'expiry', 'diameter', 'accessories']);
  });

  it('builds Màu sắc from the Color Families and Không màu, swatches included', () => {
    const colour = LENS_FACETS.find((facet) => facet.id === 'color')!;

    expect(colour.values.map((value) => value.id)).toEqual(LENS_ENTRIES.map((entry) => entry.id));
    for (const value of colour.values) {
      expect(value.kind === 'colour' && value.entry.swatches.length, value.id).toBeGreaterThan(0);
    }
  });

  it('offers every expiry schedule as Hạn sử dụng', () => {
    const expiry = LENS_FACETS.find((facet) => facet.id === 'expiry')!;

    expect(expiry.values.map((value) => value.id)).toEqual(replacementScheduleSchema.options);
  });

  // The drawn ranges overlap at 13.5 and 14.0 on purpose; which range holds such a lens is the backend's.
  it('ships the three diameter ranges as drawn, overlaps included', () => {
    expect(DIAMETER_BUCKETS.map((b) => [b.min, b.max])).toEqual([[13.0, 13.5], [13.5, 14.0], [14.0, 14.5]]);
  });

  it('offers Phụ kiện from the accessory categories, declared once', () => {
    expect(accessoryValues.map((value) => value.id)).toEqual(ACCESSORY_CATEGORIES);
  });

  it('opens the unfiltered product list from the name of every Lens Facet, with no fragment', () => {
    for (const locale of locales) {
      expect(facetHref(locale)).toBe(`/${locale}/collection/all-lenses`);
    }
  });

  it('opens all-lenses with exactly one filter the Listing accepts, for every lens value', () => {
    for (const locale of locales) {
      for (const value of lensValues) {
        const url = new URL(facetValueHref(value, locale), 'https://vivimoon.test');
        const keys = [...url.searchParams.keys()];

        expect(url.pathname, value.id).toBe(`/${locale}/collection/all-lenses`);
        expect(keys, `${value.id}: ${url.search}`).toEqual([value.filter.key]);
        // A filter the Listing drops is a link that opens the unfiltered list while claiming to narrow it.
        expect(readListing(url.searchParams).picked[value.filter.key], value.id).toEqual([value.filter.value]);
      }
    }
  });

  it('opens the accessory page with its category for every Phụ kiện value', () => {
    for (const locale of locales) {
      for (const value of accessoryValues) {
        const url = new URL(facetValueHref(value, locale), 'https://vivimoon.test');

        expect(url.pathname).toBe(`/${locale}/collection/accessories`);
        expect([...url.searchParams.entries()]).toEqual([['category', value.id]]);
        expect(isAccessoryCategory(url.searchParams.get('category') ?? undefined)).toBe(true);
      }
    }
  });

  it('points no menu row at a deleted collection or an Occasion page', () => {
    for (const locale of locales) {
      for (const href of facetHrefs(locale)) {
        expect(href).not.toMatch(/colored-lenses|daily-lenses|occasion/);
      }
    }
  });

  it('names every Lens Facet and every accessory value in both languages', () => {
    for (const locale of locales) {
      const dict = getDictionary(locale);

      for (const facet of LENS_FACETS) {
        expect(dict.nav.facets[facet.id], `${locale}: ${facet.id}`).toBeTruthy();
      }
      for (const value of accessoryValues) {
        expect(dict.accessoryCategories[value.id], `${locale}: ${value.id}`).toBeTruthy();
      }
    }
  });

  // One axis, one name: the menu and the collection filter must not offer two words for it (ADR-0017).
  it('calls expiry what the collection filter calls it', () => {
    for (const locale of locales) {
      const dict = getDictionary(locale);
      expect(dict.nav.facets.expiry, locale).toBe(dict.filters.replacement);
    }
  });

  /**
   * A link can point somewhere that holds nothing of what it names (#49), which the data
   * alone cannot show, so each lens value is followed where it goes. Emptiness is not the
   * failure: a thin mock catalog may hold nothing in a range.
   */
  it('returns only what the value names, wherever it leads', async () => {
    for (const value of lensValues) {
      const listed = await follow(facetValueHref(value, 'vi'));
      expect(listed, `${value.id} points at a collection that does not exist`).not.toBeNull();

      for (const product of listed!) {
        const where = `${value.id} returned ${product.slug}`;

        if (value.kind === 'expiry') expect(product.replacement, where).toBe(value.id);
        if (value.kind === 'diameter') {
          // The mock matches a range against the coloured zone, and a clear lens's DIA (spec #365: the measure is the backend's).
          const mm = diameterMm(product.specs.graphicDiameter ?? product.specs.diameter)!;
          expect(mm >= value.bucket.min && mm <= value.bucket.max, `${where} at ${mm}mm`).toBe(true);
        }
      }
    }
  });

  /**
   * The material values leave the menu but the collection filter still offers them as Dòng
   * lens ids, and the mock matches each to a material with `===`: rewording a fixture would
   * leave it empty.
   */
  it('keeps every material value matched to stock that exists', async () => {
    for (const { id } of MATERIAL_VALUES) {
      const listed = await mockCatalog.listProducts(parseProductQueryLoose({ material: id }));
      expect(listed, `material ${id} matches nothing in the catalog`).not.toHaveLength(0);
    }
  });
});
