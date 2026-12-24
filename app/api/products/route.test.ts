import { describe, it, expect } from 'vitest';
import { GET as listProducts } from './route';
import { GET as getProduct } from './[slug]/route';
import { GET as getCollection } from '../collections/[slug]/route';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { DELETED_COLLECTION_SLUGS } from '@/tests/deleted-collections';
import { FILTER_GROUP_IDS, LISTING_PAGE_SIZE, LISTING_PAGE_SIZE_MAX, LISTING_SORTS, listingSchema } from '@/lib/api/schemas/catalog';

function req(url: string): Request {
  return new Request(`http://localhost${url}`);
}

describe.each([
  ['GET /api/products', (search: string) => listProducts(req(`/api/products${search}`))],
  ['GET /api/collections/all-lenses', (search: string) =>
    getCollection(req(`/api/collections/all-lenses${search}`), { params: Promise.resolve({ slug: 'all-lenses' }) })],
] as const)('%s, the Listing read', (_name, get) => {
  const json = async (search: string) => (await get(search)).json();

  it('answers one page of lenses, the total, the filter groups and the powers', async () => {
    const body = await json('');
    expect(body.ok).toBe(true);
    expect(listingSchema.safeParse(body.data).success).toBe(true);
    expect(body.data.products).toHaveLength(LISTING_PAGE_SIZE);
    expect(body.data.pageSize).toBe(LISTING_PAGE_SIZE);
    expect(body.data.total).toBeGreaterThan(LISTING_PAGE_SIZE_MAX);
    expect(body.data.groups.map((g: { id: string }) => g.id)).toEqual([...FILTER_GROUP_IDS]);
  });

  it('takes each filter group, the sort, the page and the Default Rx', async () => {
    const { data: all } = await json('');
    for (const group of all.groups as { id: string; options: { id: string }[] }[]) {
      const { data } = await json(`?${group.id}=${group.options[0].id}`);
      expect(data.total, group.id).toBe((await mockCatalog.getListing({ [group.id]: group.options[0].id }))!.total);
    }
    for (const sort of LISTING_SORTS) {
      const { data } = await json(`?sort=${sort}`);
      expect(data.products.map((p: { id: string }) => p.id), sort)
        .toEqual((await mockCatalog.getListing({ sort }))!.products.map((p) => p.id));
    }
    expect((await json('?page=2')).data.page).toBe(2);
    expect((await json('?rx=-2.5,-7')).data.total).toBe((await mockCatalog.getListing({ rx: '-2.5,-7' }))!.total);
  });

  it.each([8, 9, 10, 11, 12])('takes a size and names it beside the page and the total (%i)', async (size) => {
    const { data } = await json(`?size=${size}&page=2`);
    expect(data).toMatchObject({ page: 2, pageSize: size });
    expect(data.products).toHaveLength(size);
  });

  it('has no answer of another size, or with more lenses than the largest', async () => {
    const { data } = await json(`?size=${LISTING_PAGE_SIZE_MAX}`);
    expect(listingSchema.safeParse(data).success).toBe(true);
    for (const wrong of [{ pageSize: LISTING_PAGE_SIZE - 1 }, { pageSize: LISTING_PAGE_SIZE_MAX + 1 }, { products: [...data.products, data.products[0]] }]) {
      expect(listingSchema.safeParse({ ...data, ...wrong }).success, Object.keys(wrong)[0]).toBe(false);
    }
  });

  it.each(['sort=match', 'page=0', 'page=abc', 'size=7', 'size=13', 'size=0', 'size=-9', 'size=8.5', 'size=9.0', 'size=1e1', 'size=abc', 'rx=abc', 'material=moisture,breathable', `ids=${Array.from({ length: LISTING_PAGE_SIZE + 1 }, (_, i) => `p${i}`).join(',')}`])(
    'rejects %s with validation_failed and names the field', async (search) => {
      const res = await get(`?${search}`);
      const body = await res.json();
      expect(res.status).toBe(400);
      expect(body.error.code).toBe('validation_failed');
      expect(body.error.field).toBe(search.split('=')[0]);
    });

  it('takes ids, a comma-separated list of product ids, and answers those lenses', async () => {
    const ids = (await mockCatalog.listProducts()).slice(0, 3).map((p) => p.id);
    const { data } = await json(`?ids=${ids.join(',')}`);
    expect(data.products.map((p: { id: string }) => p.id).sort()).toEqual([...ids].sort());
    expect(data.total).toBe(3);
  });

  it('ignores q: words are for Search (#487)', async () => {
    expect(await json('?q=gray&color=brown')).toEqual(await json('?color=brown'));
    expect((await get(`?q=${'x'.repeat(500)}`)).status).toBe(200);
  });

  it('ignores blank params rather than rejecting them', async () => {
    expect((await get('?type=&color=')).status).toBe(200);
    expect((await json('?size=')).data.pageSize).toBe(LISTING_PAGE_SIZE);
  });
});

describe('GET /api/collections/:slug', () => {
  it('scopes the Listing to the Collection', async () => {
    const res = await getCollection(req('/api/collections/sale'), { params: Promise.resolve({ slug: 'sale' }) });
    const body = await res.json();
    expect(body.data.collection.slug).toBe('sale');
    expect(body.data.total).toBe((await mockCatalog.getListing({}, 'sale'))!.total);
  });

  it('404s an unknown slug', async () => {
    const res = await getCollection(req('/api/collections/ghost'), { params: Promise.resolve({ slug: 'ghost' }) });
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe('not_found');
  });

  it.each(DELETED_COLLECTION_SLUGS)('404s the deleted Collection %s', async (slug) => {
    const res = await getCollection(req(`/api/collections/${slug}`), { params: Promise.resolve({ slug }) });
    expect(res.status).toBe(404);
  });
});

describe('GET /api/products/:slug', () => {
  it('returns the product', async () => {
    const res = await getProduct(req('/api/products/aqua-daily-clear'), {
      params: Promise.resolve({ slug: 'aqua-daily-clear' }),
    });
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.data.slug).toBe('aqua-daily-clear');
  });

  it('404s an unknown slug', async () => {
    const res = await getProduct(req('/api/products/ghost'), {
      params: Promise.resolve({ slug: 'ghost' }),
    });
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe('not_found');
  });
});
