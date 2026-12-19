/**
 * The Phụ kiện menu's three values, each opening `/collection/accessories?category=<id>`
 * (spec #326). The ids are declared here and their labels once in the dictionary's
 * `accessoryCategories`; the accessory page reads them, and the mock's product-menu read
 * returns them. Which categories exist is the backend's (`docs/backend-expectations.md`,
 * "Site shell"); the ids are the spec's.
 */
export const ACCESSORY_CATEGORIES = ['lens-solution', 'eye-drops', 'case-and-tools'] as const;

export type AccessoryCategoryId = (typeof ACCESSORY_CATEGORIES)[number];

export const isAccessoryCategory = (id: string | undefined): id is AccessoryCategoryId =>
  (ACCESSORY_CATEGORIES as readonly (string | undefined)[]).includes(id);
