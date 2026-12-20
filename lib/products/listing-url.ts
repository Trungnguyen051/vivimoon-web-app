import {
  FILTER_GROUP_IDS,
  parseProductQueryLoose,
  type FilterGroupId,
  type ListingSort,
  type ProductQuery,
} from '@/lib/api/schemas/catalog';
import type { DefaultRx } from '@/lib/api/schemas/rx';
import type { TileFilter } from '@/lib/api/schemas/discovery';
import type { Locale } from '@/lib/i18n/config';
import { firstParam } from '@/lib/utils/search-params';
import { DEFAULT_CARD_VIEW, parseCardView, type CardView } from './plp-card';

/**
 * A Listing's URL state (GLOSSARY.md): the one place that knows what a Collection page's
 * search params mean. Reading is `readListing`; every edit is a function from the current
 * params to the next ones, which the UI pushes. Option ids are the API's: nothing here checks
 * an id against a list of its own.
 */

/** The eight filter params, one per filter group, in the order their chips read. "Xoá lọc" removes these and nothing else. */
export const FILTER_KEYS = FILTER_GROUP_IDS;
export type FilterKey = FilterGroupId;

/** The members of a comma-separated set; none when the param is absent. */
export const splitSet = (value: string | null | undefined): string[] => value?.split(',').filter(Boolean) ?? [];

type RawParams = URLSearchParams | Record<string, string | string[] | undefined>;

export type Listing = {
  /** Only the validly parsed fields: a malformed value filters nothing, so nowhere counts it as a filter. */
  query: ProductQuery;
  /** The params as read, one value each: what every edit starts from. */
  params: URLSearchParams;
  picked: Record<FilterKey, string[]>;
  /** The page asked for, from 1; a malformed or absent `page` is 1. */
  page: number;
  /** The card view the tabs choose. */
  view: CardView;
  isFiltered: boolean;
};

export function readListing(raw: RawParams): Listing {
  // A repeated param reads as its first value, in the browser and on the server alike.
  const record: Record<string, string> = {};
  for (const [key, value] of raw instanceof URLSearchParams ? raw : Object.entries(raw)) {
    const first = firstParam(value);
    if (first !== undefined) record[key] ??= first;
  }
  const query = parseProductQueryLoose(record);
  const picked = Object.fromEntries(FILTER_KEYS.map((key) => [key, splitSet(query[key])])) as Record<FilterKey, string[]>;
  return {
    query,
    params: new URLSearchParams(record),
    picked,
    page: query.page ?? 1,
    view: parseCardView(record.view),
    isFiltered: FILTER_KEYS.some((key) => picked[key].length > 0),
  };
}

/** Where a Listing's params live: the path alone when there are none. */
export function listingHref(pathname: string, params: URLSearchParams): string {
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

/** Every edit returns to page 1 unless it says otherwise (spec #365: all but the view). */
function edited(params: URLSearchParams, edit: (next: URLSearchParams) => void, keepPage = false): URLSearchParams {
  const next = new URLSearchParams(params);
  if (!keepPage) next.delete('page');
  edit(next);
  return next;
}

function put(next: URLSearchParams, key: string, value: string | undefined) {
  if (value) next.set(key, value);
  else next.delete(key);
}

/**
 * Picks an option of a group, or takes it out when it is picked. Dòng lens holds one id, so
 * picking another replaces it; every other group adds to its set.
 */
export const toggleValue = (params: URLSearchParams, key: FilterKey, value: string) =>
  edited(params, (next) => {
    const current = readListing(params).picked[key];
    if (current.includes(value)) put(next, key, current.filter((v) => v !== value).join(','));
    else put(next, key, key === 'material' ? value : [...current, value].join(','));
  });

/**
 * Narrows to a Default Rx; both eyes at 0 is no power, so nothing is written. The auto-apply
 * keeps the page: the shopper did not ask for it.
 */
export const setRx = (params: URLSearchParams, rx: DefaultRx, { keepPage = false } = {}) =>
  edited(params, (next) => put(next, 'rx', rx.left === 0 && rx.right === 0 ? undefined : `${rx.left},${rx.right}`), keepPage);

export const clearRx = (params: URLSearchParams) => edited(params, (next) => next.delete('rx'));

/** "Xoá lọc": the eight filter params go; the power, the sort, the view and the Search words stay. */
export const clearFilters = (params: URLSearchParams) =>
  edited(params, (next) => FILTER_KEYS.forEach((key) => next.delete(key)));

/**
 * Puts exactly these filters on, in place of the ones on: the quiz's answers (spec #365). The power,
 * the sort, the view and the Search words stay, as with "Xoá lọc". An option given twice is on once.
 */
export const setFilters = (params: URLSearchParams, filters: TileFilter[]) =>
  filters.reduce(
    (next, { group, option }) => (readListing(next).picked[group].includes(option) ? next : toggleValue(next, group, option)),
    clearFilters(params),
  );

/** `default` is the Listing's own order, which the URL never carries. */
export const setSort = (params: URLSearchParams, sort: ListingSort) =>
  edited(params, (next) => put(next, 'sort', sort === 'default' ? undefined : sort));

/** Cận mắt is the default view and never written. Switching pictures keeps the page. */
export const setView = (params: URLSearchParams, view: CardView) =>
  edited(params, (next) => put(next, 'view', view === DEFAULT_CARD_VIEW ? undefined : view), true);

/** A numbered page; page 1 is never written. */
export const setPage = (params: URLSearchParams, page: number) =>
  edited(params, (next) => put(next, 'page', page > 1 ? String(page) : undefined));

/** The product list, "Tất cả mẫu lens": the Listing of the `all-lenses` Collection, unfiltered. */
export const productListPath = (locale: Locale) => `/${locale}/collection/all-lenses`;

/** The product list with these filters on and nothing else: where the quiz leads from outside the list. */
export const filtersHref = (locale: Locale, filters: TileFilter[]) =>
  listingHref(productListPath(locale), setFilters(new URLSearchParams(), filters));

/** The product list with one filter on: where a Products Home tile leads. */
export const oneFilterHref = (locale: Locale, filter: TileFilter) => filtersHref(locale, [filter]);
