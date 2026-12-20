import { FILTER_GROUP_IDS, type FilterGroup, type ProductQuery } from '@/lib/api/schemas/catalog';
import { splitSet } from '@/lib/products/listing-url';

/**
 * A filter's picked option ids, kept to the ones the Listing read lists, de-duplicated and
 * sorted. Option ids are free-form in the address, so a URL can carry junk beside a real id
 * and still render products. Left as-is it would reach GA4 verbatim: unbounded distinct ids
 * for one list, which is the cardinality problem this id exists to avoid. Sorting also keeps
 * `?color=gray,brown` and `?color=brown,gray` one list rather than two.
 */
function known(value: string | undefined, group: FilterGroup | undefined): string | undefined {
  const ids = new Set(group?.options.map((o) => o.id));
  const kept = [...new Set(splitSet(value).filter((id) => ids.has(id)))].sort();
  return kept.length > 0 ? kept.join(',') : undefined;
}

/**
 * The GA4 `item_list_id` for a collection view.
 *
 * A collection alone cannot identify the list: every tile opens `all-lenses` with one
 * filter on, so "which colour do shoppers browse" would be unanswerable from the data,
 * and a filtered view would look like the whole catalog (#57). The active filters join
 * the slug, in the filter groups' order, so the same list reports one id however its URL
 * was built. `sort` and the page are left out: they reorder or slice a list rather than
 * change which lenses it holds.
 *
 * An unfiltered view keeps the bare slug, so ids already collected stay continuous.
 */
export function collectionListId(slug: string, query: ProductQuery, groups: FilterGroup[]): string {
  const applied = FILTER_GROUP_IDS.flatMap((id) => {
    const value = known(query[id], groups.find((g) => g.id === id));
    return value ? [`${id}=${value}`] : [];
  });
  return [slug, ...applied].join(':');
}
