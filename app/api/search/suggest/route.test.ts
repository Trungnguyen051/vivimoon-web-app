import { describe, it, expect } from 'vitest';
import { GET } from './route';
import { SEARCH_MAX_LENGTH } from '@/lib/api/schemas/search';

const get = (q: string) => GET(new Request(`http://localhost/api/search/suggest?q=${encodeURIComponent(q)}`));

describe('GET /api/search/suggest', () => {
  it('finds lenses for typed words, without the Listing’s q (#487)', async () => {
    const { data } = await (await get(' gray ')).json();
    expect(data.total).toBeGreaterThan(0);
    expect(data.products.length).toBeGreaterThan(0);
    expect((await (await get('zzzz')).json()).data).toEqual({ categories: [], products: [], total: 0 });
  });

  it('takes words as long as every Search read does', async () => {
    expect((await get('a'.repeat(SEARCH_MAX_LENGTH))).status).toBe(200);
  });

  it.each(['', '   ', 'a'.repeat(SEARCH_MAX_LENGTH + 1)])('rejects "%s" and names the field', async (q) => {
    const res = await get(q);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatchObject({ code: 'validation_failed', field: 'q' });
  });
});
