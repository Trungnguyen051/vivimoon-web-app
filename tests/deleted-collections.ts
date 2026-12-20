/**
 * The Collections spec #365 deleted: the Occasion Collections (the six the app had, and the
 * `daily` one #368 briefly added), `colored-lenses` and `daily-lenses`. Each address answers
 * 404, and no link in the app or in authored content may point at one; the product list with
 * the matching filter replaces them.
 */
export const DELETED_COLLECTION_SLUGS = [
  'graduation', 'wedding', 'party', 'date', 'travel', 'photoshoot', 'daily',
  'colored-lenses', 'daily-lenses',
] as const;
