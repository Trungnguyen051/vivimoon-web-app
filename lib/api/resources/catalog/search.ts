import type { Product } from '@/lib/api/schemas/catalog';
import type { LocalizedText } from '@/lib/api/schemas/editorial';
import { vi } from '@/lib/i18n/dictionaries/vi';
import { en } from '@/lib/i18n/dictionaries/en';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { locales, type Locale } from '@/lib/i18n/config';
import { replacementScheduleSchema } from '@/lib/api/schemas/catalog';
import { lensLineOf } from '@/lib/products/lens-line';
import { listedOptions } from '@/content/mock/filter-groups';
import { foldedWords, includesEveryWord } from '@/lib/text/fold';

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

/** A name in both locales, each read from its own dictionary. */
const both = (name: (dict: Dictionary, locale: Locale) => string): LocalizedText => ({ vi: name(vi, 'vi'), en: name(en, 'en') });

/**
 * Every Suggested Category a Search can offer (GLOSSARY.md): one filter value — a Color
 * Family, makeup style, Occasion, Dòng lens or hạn sử dụng. `query` is the listing filter
 * it opens; `label` is how each locale names it, group first ("Màu sắc: Nâu").
 */
const CATEGORIES: { id: string; query: string; label: LocalizedText }[] = [
  // The Màu sắc options as the Listing read offers them (the Color Families and Trong suốt), named by their own labels.
  ...listedOptions('color').map((option) => ({
    id: `color:${option.id}`,
    query: `color=${option.id}`,
    label: both((dict, locale) => `${dict.nav.facets.color}: ${option.label[locale]}`),
  })),
  ...listedOptions('makeupStyle').map((option) => ({
    id: `makeupStyle:${option.id}`,
    query: `makeupStyle=${option.id}`,
    label: both((dict, locale) => `${dict.filters.sidebar.makeupStyle}: ${option.label[locale]}`),
  })),
  ...listedOptions('occasion').map((option) => ({
    id: `occasion:${option.id}`,
    query: `occasion=${option.id}`,
    label: both((dict, locale) => `${dict.filters.sidebar.occasion}: ${option.label[locale]}`),
  })),
  ...listedOptions('material').map((option) => ({
    id: `material:${option.id}`,
    query: `material=${option.id}`,
    label: option.label,
  })),
  ...replacementScheduleSchema.options.map((replacement) => ({
    id: `replacement:${replacement}`,
    query: `replacement=${replacement}`,
    label: both((dict) => `${dict.nav.facets.expiry}: ${dict.filters.replacements[replacement]}`),
  })),
];

/** Words that say nothing about which category is meant: the facet's own title and "lens". */
const categoryWords = (label: string) => foldedWords(label.split(': ').pop()!).filter((w) => w !== 'lens');

/**
 * The Suggested Categories for typed words, best first, at most `limit`. A category is
 * suggested when the words name it: every word of its label (in either locale) is among
 * the typed words — "nâu tự nhiên" names the brown Color Family, "1 ngày" the daily lenses.
 * Unlike a lens, a category need not match *all* the typed words: it is one way of
 * browsing beside the results, not a result.
 */
export function suggestedCategories(query: string, limit = 3): { id: string; query: string; label: LocalizedText }[] {
  const typed = new Set(foldedWords(query));
  return CATEGORIES
    .map((category) => {
      const named = locales.map((locale) => categoryWords(category.label[locale])).filter((words) => words.every((w) => typed.has(w)));
      return { category, words: Math.max(0, ...named.map((words) => words.length)) };
    })
    .filter((c) => c.words > 0)
    .sort((a, b) => b.words - a.words)
    .slice(0, limit)
    .map(({ category }) => category);
}
