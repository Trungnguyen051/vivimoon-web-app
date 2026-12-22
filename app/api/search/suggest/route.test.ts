import { describe, it, expect } from 'vitest';
import { GET } from './route';
import { mockSearch } from '@/lib/api/resources/search/mock';
import { SEARCH_MAX_LENGTH, SEARCH_SUGGEST_MIN, searchSuggestionsSchema } from '@/lib/api/schemas/search';
import { locales } from '@/lib/i18n/config';

const get = (params: Record<string, string>) => GET(new Request(`http://localhost/api/search/suggest?${new URLSearchParams(params)}`));

describe('GET /api/search/suggest', () => {
  it.each(locales)('answers good words with the suggestions read, in the asked language (%s)', async (locale) => {
    const { data } = await (await get({ q: ' lens ', locale })).json();
    expect(searchSuggestionsSchema.parse(data)).toEqual(await mockSearch.getSuggestions({ q: 'lens', locale }));
    expect(data.lenses.length).toBeGreaterThan(0);
  });

  it('takes 2 to 100 characters', async () => {
    expect([SEARCH_SUGGEST_MIN, SEARCH_MAX_LENGTH]).toEqual([2, 100]);
    expect((await get({ q: 'gr' })).status).toBe(200);
    expect((await get({ q: 'a'.repeat(100) })).status).toBe(200);
  });

  it.each(['', '   ', 'g', ' g ', 'a'.repeat(101)])('rejects "%s" and names the field', async (q) => {
    const res = await get({ q });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatchObject({ code: 'validation_failed', field: 'q' });
  });

  it('rejects a request with no words at all', async () => {
    expect((await get({})).status).toBe(400);
  });
});
