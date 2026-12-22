import { describe, it, expect } from 'vitest';
import { SEARCH_MAX_LENGTH, SEARCH_TABS } from '@/lib/api/schemas/search';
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

  it('asks for nothing without words, or with too many', () => {
    expect(readSearch({})).toBeNull();
    expect(readSearch({ q: '   ' })).toBeNull();
    expect(readSearch({ q: 'a'.repeat(SEARCH_MAX_LENGTH + 1) })).toBeNull();
    expect(readSearch({ q: 'a'.repeat(SEARCH_MAX_LENGTH) })?.q).toHaveLength(SEARCH_MAX_LENGTH);
  });
});
