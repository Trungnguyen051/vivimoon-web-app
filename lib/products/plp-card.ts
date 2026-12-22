import { FILTER_GROUP_IDS, type Product } from '@/lib/api/schemas/catalog';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { lensLineOf } from './lens-line';
import type { Listing } from './listing-url';
import type { Locale } from '@/lib/i18n/config';
import { fill } from '@/lib/i18n/fill';
import { formatCount } from '@/lib/utils/format';

/**
 * The product list's three views, in the order the tabs draw them: Cận mắt, Lens, Ảnh mẫu
 * (spec #365). `closeUp` (Cận mắt) is the default and never written to the URL.
 */
export const CARD_VIEWS = ['closeUp', 'eye', 'face'] as const;
export type CardView = (typeof CARD_VIEWS)[number];
export const DEFAULT_CARD_VIEW: CardView = 'closeUp';
export const parseCardView = (value: string | undefined): CardView =>
  CARD_VIEWS.find((v) => v === value) ?? DEFAULT_CARD_VIEW;

/** A card's picture for a view, as the lens carries it; a lens with none for the view shows its own first picture. */
export const cardImage = (product: Product, view: CardView): string =>
  product.cardImages?.[view] ?? product.images[0];

const mm = (spec: string) => spec.replace(/\s*mm$/i, '');

/** The Dòng lens the sidebar filters on ("Khoá ẩm"), if the material maps to one. */
export function lineLabel(product: Product, dict: Dictionary): string | undefined {
  const line = lensLineOf(product.specs.material);
  return line && dict.collection.card.lines[line];
}

/**
 * "Khoá ẩm • 1 tháng • GDIA 13.3" — the card's spec line as drawn: Dòng lens, replacement, then GDIA or, for a clear lens, "Trong suốt".
 * The card draws "•" between them (`1098:70787`), Search's lens row "·" (`1334:33301`).
 */
export function specLine(product: Product, dict: Dictionary, dot: '•' | '·' = '•'): string {
  return [
    lineLabel(product, dict),
    dict.filters.replacements[product.replacement],
    product.productLine === 'trongSuot'
      ? dict.filters.productLines.trongSuot
      : product.specs.graphicDiameter && `GDIA ${mm(product.specs.graphicDiameter)}`,
  ].filter(Boolean).join(` ${dot} `);
}

/**
 * The spec line under the name in quick-add, the product page and its sheet (spec #384): the card's
 * spec line, then "Đã bán {n}" when the lens has a sold count.
 */
export function buyBoxSpecLine(product: Product, dict: Dictionary, locale: Locale): string {
  return [
    specLine(product, dict),
    product.soldCount ? fill(dict.pdp.sold, { n: formatCount(product.soldCount, locale) }) : undefined,
  ].filter(Boolean).join(' • ');
}

/**
 * Whether the quiz card takes its slot in the list's grid (spec #365): not with two or more filter
 * groups on, a total under six, or once it was answered or closed this visit. The power
 * is not a filter group.
 */
export const showQuizCard = (listing: Listing, total: number, dismissed: boolean) =>
  !dismissed && total >= 6
  && FILTER_GROUP_IDS.filter((group) => listing.picked[group].length > 0).length < 2;
