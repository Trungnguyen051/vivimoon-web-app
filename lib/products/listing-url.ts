import {
  COLLECTION_PAGE_SIZE as PAGE_SIZE,
  parseProductQueryLoose,
  productQuerySchema,
  type ProductQuery,
} from '@/lib/api/schemas/catalog';
import type { DefaultRx } from '@/lib/api/schemas/rx';
import { firstParam } from '@/lib/utils/search-params';
import { parseCardView, type CardView } from './plp-card';

/**
 * A Listing's URL state (GLOSSARY.md): the one place that knows what a Collection page's
 * search params mean. Reading is `readListing`; every edit is a function from the current
 * params to the next ones, which the UI pushes.
 */

/** What a Listing is, not how it is narrowed: "Xoá tất cả" leaves these, and "show all" leaves all but the sort. */
const IDENTITY_KEYS = ['sort', 'quiz', 'q'] as const;
/** Every other catalog query field, so "Xoá tất cả" cannot fall behind a new one. */
const FILTER_KEYS = Object.keys(productQuerySchema.shape)
  .filter((key) => !(IDENTITY_KEYS as readonly string[]).includes(key)) as (keyof ProductQuery)[];

/** The filters that hold a comma-separated set, in the order their chips read. */
export const SET_KEYS = [
  'material', 'color', 'productLine', 'replacement', 'diameter', 'makeupStyle', 'series', 'occasion', 'brandId',
] as const satisfies readonly (keyof ProductQuery)[];
export type SetKey = (typeof SET_KEYS)[number];

/** The members of a comma-separated set; none when the param is absent. */
export const splitSet = (value: string | null | undefined): string[] => value?.split(',').filter(Boolean) ?? [];

type RawParams = URLSearchParams | Record<string, string | string[] | undefined>;

export type Listing = {
  /** Only the validly parsed fields: a malformed value filters nothing, so nowhere counts it as a filter. */
  query: ProductQuery;
  picked: Record<SetKey, string[]>;
  /** How many lenses to show: `?show=`, in whole pages, so a shared link opens on as many as it showed. */
  shown: number;
  /** The "Xem ảnh" card view. */
  view: CardView;
  isFiltered: boolean;
  /** The params of the same Listing with nothing narrowing it: the Quiz answers or Search words, no sort. */
  showAll: URLSearchParams;
};

export function readListing(raw: RawParams): Listing {
  // A repeated param reads as its first value, in the browser and on the server alike.
  const params: Record<string, string | undefined> = {};
  for (const [key, value] of raw instanceof URLSearchParams ? raw : Object.entries(raw)) params[key] ??= firstParam(value);
  const query = parseProductQueryLoose(params);
  const showAll = new URLSearchParams();
  if (query.quiz) showAll.set('quiz', query.quiz);
  if (query.q) showAll.set('q', query.q);
  return {
    query,
    picked: Object.fromEntries(SET_KEYS.map((key) => [key, splitSet(query[key])])) as Record<SetKey, string[]>,
    shown: Math.max(PAGE_SIZE, Math.ceil((Number.parseInt(params.show ?? '', 10) || 0) / PAGE_SIZE) * PAGE_SIZE),
    view: parseCardView(params.view),
    isFiltered: FILTER_KEYS.some((key) => query[key] !== undefined),
    showAll,
  };
}

/** Where a Listing's params live: the path alone when there are none. */
export function listingHref(pathname: string, params: URLSearchParams): string {
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

/** An edit restarts the paging unless it says otherwise: the result `show` counted is gone. */
function edited(params: URLSearchParams, edit: (next: URLSearchParams) => void, keepPaging = false): URLSearchParams {
  const next = new URLSearchParams(params);
  if (!keepPaging) next.delete('show');
  edit(next);
  return next;
}

function put(next: URLSearchParams, key: string, value: string | undefined) {
  if (value) next.set(key, value);
  else next.delete(key);
}

/** Adds a value to a filter's set, or takes it out when it is there. */
export const toggleValue = (params: URLSearchParams, key: SetKey, value: string) =>
  edited(params, (next) => {
    const current = readListing(params).picked[key];
    put(next, key, (current.includes(value) ? current.filter((v) => v !== value) : [...current, value]).join(','));
  });

export const setPriceRange = (params: URLSearchParams, min: string | undefined, max: string | undefined) =>
  edited(params, (next) => {
    put(next, 'minPrice', min);
    put(next, 'maxPrice', max);
  });

/** Narrows to a Default Rx. The auto-apply keeps the paging: the shopper did not ask for it. */
export const setRx = (params: URLSearchParams, rx: DefaultRx, { keepPaging = false } = {}) =>
  edited(params, (next) => next.set('rx', `${rx.left},${rx.right}`), keepPaging);

export const clearRx = (params: URLSearchParams) => edited(params, (next) => next.delete('rx'));

/** "Xoá tất cả": every filter goes; what the Listing is, and its sort, stay. */
export const clearFilters = (params: URLSearchParams) =>
  edited(params, (next) => FILTER_KEYS.forEach((key) => next.delete(key)));

/** `undefined` is the Listing's default order, which the URL never carries. */
export const setSort = (params: URLSearchParams, sort: string | undefined) =>
  edited(params, (next) => put(next, 'sort', sort));

/** Người mẫu is the default view and never written. Switching photos keeps the paging. */
export const setView = (params: URLSearchParams, view: CardView) =>
  edited(params, (next) => put(next, 'view', view === 'face' ? undefined : view), true);

/** "Xem thêm": one more page on top of the `shown` lenses, everything else as it is. */
export const loadMore = (params: URLSearchParams, shown: number) =>
  edited(params, (next) => next.set('show', String(shown + PAGE_SIZE)), true);
