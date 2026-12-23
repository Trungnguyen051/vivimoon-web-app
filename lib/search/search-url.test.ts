import { describe, it, expect } from 'vitest';
import { SEARCH_MAX_LENGTH, SEARCH_SORTS, SEARCH_TABS } from '@/lib/api/schemas/search';
import { locales } from '@/lib/i18n/config';
import { readSearch, searchHref } from './search-url';

const read = (address: string) => readSearch(Object.fromEntries(new URL(address, 'https://vivimoon.test').searchParams));

describe('a Search address', () => {
  it.each(locales)('is written and read back for every tab (%s)', (locale) => {
    for (const tab of SEARCH_TABS) {
      const href = searchHref(locale, 'đeo lens & 100%', tab);
      expect(href.startsWith(`/${locale}/search?q=`)).toBe(true);
      expect(read(href)).toEqual({ q: 'đeo lens & 100%', tab });
    }
    expect(searchHref(locale, 'gray')).toBe(`/${locale}/search?q=gray`);
  });

  it('trims the words and reads the first of a repeated param', () => {
    expect(readSearch({ q: ['  gray ', 'brown'], tab: ['lens', 'blog'] })).toEqual({ q: 'gray', tab: 'lens' });
  });

  it('reads any other tab as "Tất cả"', () => {
    expect(readSearch({ q: 'gray', tab: 'guides' })).toEqual({ q: 'gray', tab: 'all' });
  });

  it('writes and reads back every sort and a page, "Mặc định" and page 1 left out', () => {
    for (const sort of SEARCH_SORTS) {
      const href = searchHref('vi', 'gray', 'lens', { sort, page: 3 });
      expect(href).toBe(`/vi/search?q=gray&tab=lens${sort === 'default' ? '' : `&sort=${sort}`}&page=3`);
      expect(read(href)).toEqual({ q: 'gray', tab: 'lens', sort: sort === 'default' ? undefined : sort, page: 3 });
    }
    expect(searchHref('vi', 'gray', 'blog', { page: 1 })).toBe('/vi/search?q=gray&tab=blog');
  });

  it.each(['discount', 'cheapest', ''])('reads the sort "%s", not one of Search’s, as absent', (sort) => {
    expect(readSearch({ q: 'gray', tab: 'lens', sort })?.sort).toBeUndefined();
  });

  it.each(['0', '-1', '1.5', 'abc', '', '9'.repeat(400)])('reads the page "%s" as absent', (page) => {
    expect(readSearch({ q: 'gray', tab: 'lens', page })?.page).toBeUndefined();
  });

  it('reads a sort on the Lens tab only, and no page on "Tất cả"', () => {
    const extra = { q: 'gray', sort: 'newest', page: '2' };
    expect(readSearch(extra)).toEqual({ q: 'gray', tab: 'all' });
    expect(readSearch({ ...extra, tab: 'blog' })).toEqual({ q: 'gray', tab: 'blog', page: 2 });
  });

  it('asks for nothing without words, or with too many', () => {
    expect(readSearch({})).toBeNull();
    expect(readSearch({ q: '   ' })).toBeNull();
    expect(readSearch({ q: 'a'.repeat(SEARCH_MAX_LENGTH + 1) })).toBeNull();
    expect(readSearch({ q: 'a'.repeat(SEARCH_MAX_LENGTH) })?.q).toHaveLength(SEARCH_MAX_LENGTH);
  });
});
