import { describe, it, expect } from 'vitest';
import { collectionListId } from './list-id';
import { FILTER_GROUP_IDS, parseProductQueryLoose } from '@/lib/api/schemas/catalog';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';

const { groups } = (await mockCatalog.getListing())!;

const idFor = (slug: string, search: string) =>
  collectionListId(slug, parseProductQueryLoose(Object.fromEntries(new URLSearchParams(search))), groups);

/**
 * `view_item_list` identified a list by its collection alone, so every tile reported
 * `all-lenses` — the questions those tiles exist to answer could not be answered from
 * the data (#57).
 */
describe('collectionListId', () => {
  it('leaves an unfiltered view on the bare slug, whatever its sort or page', () => {
    expect(idFor('all-lenses', '')).toBe('all-lenses');
    expect(idFor('all-lenses', 'sort=newest&page=2')).toBe('all-lenses');
  });

  // Walks the read's groups: every option of every group narrows the list, so each gets its own id.
  it.each(groups.flatMap((g) => g.options.map((o) => `${g.id}=${o.id}`)))('reads %s as the filter it describes', (search) => {
    expect(idFor('all-lenses', search)).toBe(`all-lenses:${search}`);
  });

  it('tells two options of a group apart', () => {
    expect(idFor('all-lenses', 'color=brown')).not.toBe(idFor('all-lenses', 'color=black'));
  });

  /** Otherwise one list reports under several ids depending on how the URL was built. */
  it('does not depend on the order the params arrived in, or the order within a set', () => {
    const id = idFor('all-lenses', 'color=brown,gray&replacement=daily');
    expect(idFor('all-lenses', 'replacement=daily&color=gray,brown')).toBe(id);
    expect(idFor('all-lenses', 'color=brown,gray,brown&replacement=daily')).toBe(id);
    expect(id).toBe('all-lenses:color=brown,gray:replacement=daily');
  });

  it('keeps only ids the read lists, and drops a filter with none', () => {
    expect(idFor('all-lenses', `color=brown,${'x'.repeat(200)}`)).toBe('all-lenses:color=brown');
    for (const key of FILTER_GROUP_IDS) expect(idFor('all-lenses', `${key}=chartreuse`), key).toBe('all-lenses');
  });
});
