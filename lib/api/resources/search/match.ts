import type { Product } from '@/lib/api/schemas/catalog';
import { vi } from '@/lib/i18n/dictionaries/vi';
import { en } from '@/lib/i18n/dictionaries/en';
import { lensLineOf } from '@/lib/products/lens-line';
import { includesEveryWord } from '@/lib/text/fold';

/**
 * The words a shopper sees on a lens, in both locales (GLOSSARY.md "Search"): its name,
 * color names and Color Family, Dòng lens, product line, hạn sử dụng, makeup styles and
 * Occasions — plus "lens" itself and whether it comes with a power, which is how shoppers
 * phrase a search ("lens nâu không độ").
 */
function searchText(product: Product): string {
  const material = lensLineOf(product.specs.material);
  const named = (table: object, key: string | undefined) => (key ? (table as Record<string, string | undefined>)[key] : undefined);
  const words: (string | undefined)[] = ['lens', product.name];
  for (const dict of [vi, en]) {
    const t = dict.filters.sidebar;
    words.push(
      ...product.variants.flatMap((v) => [v.colorLabel, named(dict.filters.colors, v.color)]),
      named(dict.collection.card.lines, material),
      named(dict.filters.productLines, product.productLine),
      named(dict.filters.replacements, product.replacement),
      ...(product.makeupStyles ?? []).map((m) => named(t.makeupStyles, m)),
      ...(product.occasions ?? []).map((o) => named(t.occasions, o)),
    );
  }
  const range = product.sphRange;
  if (range && range.max >= 0) words.push('không độ', 'no power');
  if (range && range.min < 0) words.push('có độ', 'cận', 'with power');
  return words.filter(Boolean).join(' ');
}

/** Whether a lens matches a Search: every typed word appears among the words shown on it. */
export function matchesSearch(product: Product, query: string): boolean {
  return includesEveryWord(searchText(product), query);
}
