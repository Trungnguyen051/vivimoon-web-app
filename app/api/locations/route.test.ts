import { describe, it, expect } from 'vitest';
import { GET } from './route';
import { locations } from '@/content/mock';

const get = (query = '') => GET(new Request(`http://localhost/api/locations${query}`));

describe('GET /api/locations', () => {
  it('serves the provinces with no query', async () => {
    const body = await (await get()).json();
    expect(body.data).toEqual(Object.keys(locations));
  });

  it.each(Object.keys(locations))('serves the wards of %s', async (province) => {
    const body = await (await get(`?province=${encodeURIComponent(province)}`)).json();
    expect(body.data).toEqual(locations[province]);
  });

  it('400s an empty province instead of serving the provinces', async () => {
    expect((await get('?province=')).status).toBe(400);
  });

  it('serves no wards for an unknown province', async () => {
    expect((await (await get('?province=Nowhere')).json()).data).toEqual([]);
  });
});
