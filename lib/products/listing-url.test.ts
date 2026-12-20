import { describe, it, expect } from 'vitest';
import { FILTER_GROUP_IDS, LISTING_SORTS } from '@/lib/api/schemas/catalog';
import {
  FILTER_KEYS, clearFilters, clearRx, filtersHref, listingHref, oneFilterHref, productListPath, readListing, setFilters, setPage, setRx, setSort, setView, splitSet, toggleValue,
} from './listing-url';

const params = (search: string) => new URLSearchParams(search);
const text = (next: URLSearchParams) => decodeURIComponent(next.toString());
/** One picked id per filter param, as the address writes it. */
const everyFilter = FILTER_KEYS.map((key) => `${key}=some-${key}`).join('&');

describe('readListing', () => {
  it('reads each param', () => {
    const listing = readListing(params(
      'color=brown,clear&replacement=daily&price=100k-300k&rx=-2.5,-3&q=nâu&sort=newest&view=face&page=3',
    ));
    expect(listing.query).toEqual({
      color: 'brown,clear', replacement: 'daily', price: '100k-300k', rx: '-2.5,-3', q: 'nâu', sort: 'newest', page: 3,
    });
    expect(listing.picked.color).toEqual(['brown', 'clear']);
    expect(listing.picked.price).toEqual(['100k-300k']);
    expect(listing.picked.series).toEqual([]);
    expect(listing.page).toBe(3);
    expect(listing.view).toBe('face');
    expect(listing.isFiltered).toBe(true);
  });

  it('has one filter param per filter group, under the group’s id', () => {
    expect(FILTER_KEYS).toEqual(FILTER_GROUP_IDS);
    expect(Object.keys(readListing(params(everyFilter)).picked)).toEqual([...FILTER_GROUP_IDS]);
    for (const key of FILTER_KEYS) expect(readListing(params(`${key}=x`)).picked[key], key).toEqual(['x']);
  });

  it('reads the page’s own searchParams record the same way', () => {
    expect(readListing({ color: 'brown', view: undefined }).picked.color).toEqual(['brown']);
  });

  it('reads a repeated param as its first value, from the browser and from the server', () => {
    expect(readListing(params('color=brown&color=gray')).picked.color).toEqual(['brown']);
    expect(readListing({ color: ['brown', 'gray'] }).picked.color).toEqual(['brown']);
  });

  it('opens on page 1 of Cận mắt pictures with nothing in the URL', () => {
    expect(readListing({})).toMatchObject({ query: {}, page: 1, view: 'closeUp', isFiltered: false });
  });

  it('takes any option id the API might list: the page checks none against a list of its own', () => {
    expect(readListing(params('occasion=a-new-occasion&price=under-50k')).picked)
      .toMatchObject({ occasion: ['a-new-occasion'], price: ['under-50k'] });
  });

  it.each(['', 'abc', '0', '-2', '1.5', '2abc', '02'])('counts the malformed page=%s as absent', (page) => {
    const listing = readListing({ page });
    expect(listing.page).toBe(1);
    expect(listing.query.page).toBeUndefined();
  });

  it.each(['show=16', 'minPrice=100000', 'maxPrice=300000', 'quiz=experience-never', 'productLine=coMau'])(
    'reads the old %s as nothing', (search) => {
      const listing = readListing(params(search));
      expect(listing.query).toEqual({});
      expect(listing.isFiltered).toBe(false);
      expect(listing.page).toBe(1);
    });

  it('reads a Dòng lens holding two ids as no Dòng lens', () => {
    expect(readListing(params('material=moisture,breathable')).picked.material).toEqual([]);
  });

  it('reads each of the six sorts, and nothing else', () => {
    for (const sort of LISTING_SORTS) expect(readListing({ sort }).query.sort).toBe(sort);
    expect(readListing({ sort: 'match' }).query.sort).toBeUndefined();
  });

  describe('isFiltered', () => {
    it.each(['sort=newest', 'q=nâu', 'view=eye&page=2', 'rx=-1,-1', 'utm_source=zalo'])(
      'is not filtered by %s: only the eight filter params filter', (search) => {
        expect(readListing(params(search)).isFiltered).toBe(false);
      });

    it.each(FILTER_KEYS)('is filtered by %s', (key) => {
      expect(readListing(params(`${key}=x`)).isFiltered).toBe(true);
    });
  });
});

describe('splitSet', () => {
  it('splits a comma-separated set, and reads an absent or empty param as no values', () => {
    expect(splitSet('daily,monthly')).toEqual(['daily', 'monthly']);
    expect(splitSet(undefined)).toEqual([]);
    expect(splitSet(null)).toEqual([]);
    expect(splitSet('')).toEqual([]);
  });
});

describe('editing a Listing', () => {
  it('toggles an option into a group’s set', () => {
    expect(text(toggleValue(params('replacement=daily'), 'replacement', 'monthly'))).toBe('replacement=daily,monthly');
    expect(text(toggleValue(params('sort=newest'), 'price', '0-100k'))).toBe('sort=newest&price=0-100k');
  });

  it('toggles an option out, and drops the param with its last value', () => {
    expect(text(toggleValue(params('makeupStyle=pink,orange'), 'makeupStyle', 'pink'))).toBe('makeupStyle=orange');
    expect(text(toggleValue(params('makeupStyle=pink&color=brown'), 'makeupStyle', 'pink'))).toBe('color=brown');
  });

  it('holds one Dòng lens: picking another replaces it, picking it again takes it out', () => {
    expect(text(toggleValue(params('material=moisture'), 'material', 'breathable'))).toBe('material=breathable');
    expect(text(toggleValue(params('material=moisture'), 'material', 'moisture'))).toBe('');
  });

  it('sets and clears the Rx, leaving the other filters', () => {
    expect(text(setRx(params('color=brown'), { left: -2.5, right: -3 }))).toBe('color=brown&rx=-2.5,-3');
    expect(text(setRx(params('color=brown'), { left: 0, right: -3 }))).toBe('color=brown&rx=0,-3');
    expect(text(clearRx(params('rx=-2.5,-3&occasion=party')))).toBe('occasion=party');
  });

  it('writes no rx when both eyes are 0', () => {
    expect(text(setRx(params('rx=-1,-1&color=brown'), { left: 0, right: 0 }))).toBe('color=brown');
  });

  it('"Xoá lọc" removes the eight filter params and keeps the power, the sort, the view and the Search words', () => {
    expect(text(clearFilters(params(`${everyFilter}&rx=-1,-1&sort=price-asc&view=eye&q=nâu`))))
      .toBe('rx=-1,-1&sort=price-asc&view=eye&q=nâu');
  });

  it('writes a chosen sort, and nothing for the default order', () => {
    for (const sort of LISTING_SORTS.filter((s) => s !== 'default')) {
      expect(text(setSort(params('color=brown'), sort))).toBe(`color=brown&sort=${sort}`);
    }
    expect(text(setSort(params('color=brown&sort=newest'), 'default'))).toBe('color=brown');
  });

  it('writes a chosen card view, and nothing for Cận mắt', () => {
    expect(text(setView(params('color=brown'), 'face'))).toBe('color=brown&view=face');
    expect(text(setView(params('view=eye'), 'closeUp'))).toBe('');
  });

  it('writes a page number, and never page 1', () => {
    expect(text(setPage(params('color=brown'), 3))).toBe('color=brown&page=3');
    expect(text(setPage(params('color=brown&page=3'), 1))).toBe('color=brown');
  });

  it('returns to page 1 on every edit except the view', () => {
    const at = params('replacement=daily&rx=-1,-1&page=3');
    for (const next of [
      toggleValue(at, 'replacement', 'monthly'), setRx(at, { left: -2, right: -2 }), clearRx(at), clearFilters(at),
      setSort(at, 'newest'),
    ]) expect(next.has('page'), text(next)).toBe(false);
    expect(text(setView(at, 'eye'))).toBe('replacement=daily&rx=-1,-1&page=3&view=eye');
  });

  it('keeps the page through an auto-applied Default Rx', () => {
    expect(text(setRx(params('page=2'), { left: -1, right: -2 }, { keepPage: true }))).toBe('page=2&rx=-1,-2');
  });

  it('never changes the params it was given', () => {
    const at = params('color=brown&page=2');
    clearFilters(at);
    expect(at.toString()).toBe('color=brown&page=2');
  });

  it('builds the address from the path and the params', () => {
    expect(listingHref('/vi/collection/all-lenses', params(''))).toBe('/vi/collection/all-lenses');
    expect(listingHref('/vi/collection/all-lenses', setPage(params(''), 2))).toBe('/vi/collection/all-lenses?page=2');
  });
});

describe('oneFilterHref', () => {
  it.each(FILTER_KEYS)('opens the product list with one %s option on, and nothing else', (group) => {
    const url = new URL(oneFilterHref('vi', { group, option: 'some-id' }), 'https://vivimoon.test');
    expect(url.pathname).toBe(productListPath('vi'));
    const listing = readListing(url.searchParams);
    expect(listing.picked[group]).toEqual(['some-id']);
    expect([...url.searchParams.keys()]).toEqual([group]);
  });
});

describe('setFilters (the quiz’s answers)', () => {
  const answers = [
    { group: 'color', option: 'brown' }, { group: 'color', option: 'black' }, { group: 'replacement', option: 'daily' },
  ] as const;

  it('replaces the filters on with the ones given, keeping the power, sort, view and words, on page 1', () => {
    const at = params('material=moisture&color=gray&occasion=party&rx=-1,-1&sort=price-asc&view=eye&q=nâu&page=3');
    const listing = readListing(setFilters(at, [...answers]));
    expect(listing.picked).toEqual({ ...Object.fromEntries(FILTER_KEYS.map((key) => [key, []])), color: ['brown', 'black'], replacement: ['daily'] });
    expect(listing.query).toMatchObject({ rx: '-1,-1', sort: 'price-asc', q: 'nâu' });
    expect(listing.view).toBe('eye');
    expect(listing.page).toBe(1);
  });

  it('with no filters given is "Xoá lọc", and an option given twice is on once', () => {
    const at = params('color=gray&sort=newest');
    expect(setFilters(at, []).toString()).toBe(clearFilters(at).toString());
    expect(readListing(setFilters(at, [answers[0], answers[0]])).picked.color).toEqual(['brown']);
  });

  it('opens the product list with exactly those filters from elsewhere', () => {
    const url = new URL(filtersHref('en', [...answers]), 'https://vivimoon.test');
    expect(url.pathname).toBe(productListPath('en'));
    expect(url.search).toBe('?color=brown%2Cblack&replacement=daily');
    expect(filtersHref('vi', [])).toBe(productListPath('vi'));
  });
});
