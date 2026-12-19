import { FILTER_GROUP_IDS, parseRxPair, type Product } from '@/lib/api/schemas/catalog';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { MATERIAL_VALUES } from './lens-facets';
import { firstParam } from '@/lib/utils/search-params';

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
  const line = MATERIAL_VALUES.find((m) => m.material === product.specs.material);
  return line ? dict.collection.card.lines[line.id] : undefined;
}

/** "Khoá ẩm • 1 tháng • GDIA 13.3" — the card's spec line as drawn: Dòng lens, replacement, then GDIA or, for a clear lens, "Trong suốt". */
export function specLine(product: Product, dict: Dictionary): string {
  return [
    lineLabel(product, dict),
    dict.filters.replacements[product.replacement],
    product.productLine === 'trongSuot'
      ? dict.filters.productLines.trongSuot
      : product.specs.graphicDiameter && `GDIA ${mm(product.specs.graphicDiameter)}`,
  ].filter(Boolean).join(' • ');
}

/** A page's search params as Next hands them over: a repeated param is an array. */
type RawParams = Record<string, string | string[] | undefined>;

/**
 * How many groups narrow the list: the eight filter groups, and Độ của bạn (`rx=L,R`, #196).
 * A malformed `rx` filters nothing, so it isn't a group either.
 */
export const activeFilterGroups = (params: RawParams) =>
  FILTER_GROUP_IDS.filter((key) => firstParam(params[key])).length
  + (parseRxPair(firstParam(params.rx) ?? '') ? 1 : 0);

/** The designer's "Rule hiện / ẩn card Quiz" (Figma PLP 55:2). */
export const showQuizCard = (params: RawParams, total: number) =>
  firstParam(params.from) !== 'quiz' && !firstParam(params.q)?.trim()
  && activeFilterGroups(params) < 2 && total >= 6;
