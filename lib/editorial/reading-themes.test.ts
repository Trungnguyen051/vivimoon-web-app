import { describe, it, expect } from 'vitest';
import {
  READING_THEME_ENTRIES,
  readingThemeDestination,
  readingThemeHref,
  readingThemeQuery,
} from './reading-themes';
import { readingThemeSchema, type ReadingTheme } from '@/lib/api/schemas/editorial';
import { catalog } from '@/lib/api/resources/catalog';
import { parseProductQueryLoose } from '@/lib/api/schemas/catalog';

describe('Reading Theme destinations', () => {
  it('has exactly one entry per Reading Theme', () => {
    expect(READING_THEME_ENTRIES.map((e) => e.readingTheme).sort()).toEqual(
      [...readingThemeSchema.options].sort(),
    );
  });

  /**
   * The table is partial on purpose (ADR-0018). Chăm sóc lens is about solution, cases
   * and hygiene; the catalog sells lenses. An article under it ends without a product
   * strip or a banner, which is the honest outcome — defaulting it to the whole catalog
   * would merchandise lenses beneath an article about cleaning solution.
   */
  it('gives chăm sóc lens no destination, and every other theme one', () => {
    expect(readingThemeDestination('care')).toBeNull();

    for (const theme of readingThemeSchema.options.filter((t) => t !== 'care')) {
      expect(readingThemeDestination(theme), theme).not.toBeNull();
    }
  });

  it('carries its filter in the href, so one link opens a narrowed collection', () => {
    const natural = readingThemeDestination('natural')!;
    const beginner = readingThemeDestination('beginner')!;

    expect(readingThemeHref(natural, 'vi')).toBe('/vi/collection/all-lenses?color=brown,gray');
    // An unfiltered destination carries no query at all rather than a trailing "?".
    expect(readingThemeHref(beginner, 'en')).toBe('/en/collection/beginner-friendly');
  });

  /**
   * A material is free-form catalog wording, so it is escaped as a value — and only as a
   * value. Decoding a whole built query string would hand back any `&`, `=` or `#` inside
   * it as a live delimiter, opening the collection with a filter nobody chose.
   */
  it('escapes a free-form filter value without touching the delimiters', () => {
    const comfort = readingThemeDestination('comfort')!;

    expect(readingThemeHref(comfort, 'vi')).toBe('/vi/collection/all-lenses?material=breathable');
    expect(new URL(readingThemeHref(comfort, 'vi'), 'https://x').searchParams.get('material'))
      .toBe(comfort.material);

    expect(readingThemeHref({ ...comfort, material: 'A & B=C#D' }, 'vi'))
      .toBe('/vi/collection/all-lenses?material=A%20%26%20B%3DC%23D');
    expect(new URL(readingThemeHref({ ...comfort, material: 'A & B=C#D' }, 'vi'), 'https://x').searchParams.get('material'))
      .toBe('A & B=C#D');
  });

  /**
   * The banner states "Xem {n} mẫu…", so a destination that resolves to nothing is a link
   * promising products it will not show. Each link is followed to the list it opens.
   */
  it.each(READING_THEME_ENTRIES.filter((e) => e.kind === 'collection'))('never points a shopper at an empty list ($readingTheme)', async (entry) => {
    expect((await follow(entry.readingTheme)).total).toBeGreaterThan(0);
  });

  /** The page counts with the query its link carries, so the number and the list cannot disagree. */
  it.each(READING_THEME_ENTRIES.filter((e) => e.kind === 'collection'))('counts with the query its link carries ($readingTheme)', async (entry) => {
    const destination = readingThemeDestination(entry.readingTheme)!;
    const counted = await catalog.getListing(readingThemeQuery(destination), destination.collection);
    expect(counted!.total).toBe((await follow(entry.readingTheme)).total);
  });

  /** Fourteen of the twenty-four catalog products are Silicone Hydrogel, counted from the fixtures: the Dòng lens "Lens cho mắt thở". */
  it('narrows comfort to the breathable Dòng lens, not the whole collection', async () => {
    const { total } = await follow('comfort');
    expect(total).toBe(14);
    expect(total).toBeLessThan((await catalog.getListing({}, 'all-lenses'))!.total);
  });
});

/** The list a theme's banner link opens, by the product list's own path: its address read and answered by the Listing read. */
async function follow(readingTheme: ReadingTheme) {
  const url = new URL(readingThemeHref(readingThemeDestination(readingTheme)!, 'vi'), 'https://x');
  const listing = await catalog.getListing(parseProductQueryLoose(Object.fromEntries(url.searchParams)), url.pathname.split('/collection/')[1]);
  if (!listing) throw new Error(`${readingTheme} opens a Collection that does not exist`);
  return listing;
}
