import { describe, it, expect } from 'vitest';
import { COLLECTION_PAGE_SIZE as PAGE_SIZE, productQuerySchema } from '@/lib/api/schemas/catalog';
import { quiz } from '@/content/quiz';
import {
  SET_KEYS, clearFilters, clearRx, listingHref, loadMore, readListing, setPriceRange, setRx, setSort, setView,
  splitSet, toggleValue,
} from './listing-url';

const params = (search: string) => new URLSearchParams(search);
const text = (next: URLSearchParams) => decodeURIComponent(next.toString());
const [optionA, optionB] = quiz.questions.map((q) => q.options[0].id);

describe('readListing', () => {
  it('reads each param', () => {
    const listing = readListing(params(
      `color=brown,gray&replacement=daily&minPrice=200000&maxPrice=300000&rx=-2.5,-3&q=nâu&quiz=${optionA},${optionB}&sort=newest&view=closeUp&show=16`,
    ));
    expect(listing.query).toEqual({
      color: 'brown,gray', replacement: 'daily', minPrice: 200000, maxPrice: 300000, rx: '-2.5,-3',
      q: 'nâu', quiz: `${optionA},${optionB}`, sort: 'newest',
    });
    expect(listing.picked.color).toEqual(['brown', 'gray']);
    expect(listing.picked.replacement).toEqual(['daily']);
    expect(listing.picked.series).toEqual([]);
    expect(listing.view).toBe('closeUp');
    expect(listing.shown).toBe(16);
    expect(listing.isFiltered).toBe(true);
  });

  it('reads the page’s own searchParams record the same way', () => {
    expect(readListing({ color: 'brown', view: undefined }).picked.color).toEqual(['brown']);
  });

  it('reads a repeated param as its first value, from the browser and from the server', () => {
    expect(readListing(params('color=brown&color=gray')).picked.color).toEqual(['brown']);
    expect(readListing({ color: ['brown', 'gray'] }).picked.color).toEqual(['brown']);
  });

  it('opens on one page of Người mẫu photos with nothing in the URL', () => {
    expect(readListing({})).toMatchObject({ query: {}, shown: PAGE_SIZE, view: 'face', isFiltered: false });
  });

  it.each([
    ['', PAGE_SIZE], ['abc', PAGE_SIZE], ['-8', PAGE_SIZE], ['1', PAGE_SIZE],
    [String(PAGE_SIZE + 1), PAGE_SIZE * 2], [String(PAGE_SIZE * 3), PAGE_SIZE * 3],
  ])('rounds ?show=%s up to whole pages', (show, shown) => {
    expect(readListing({ show }).shown).toBe(shown);
  });

  it('holds a set key for every catalog filter that is not a price or the Rx', () => {
    const others = ['minPrice', 'maxPrice', 'rx', 'sort', 'quiz', 'q'];
    expect([...SET_KEYS].sort()).toEqual(Object.keys(productQuerySchema.shape).filter((k) => !others.includes(k)).sort());
  });

  describe('isFiltered', () => {
    it.each(['sort=newest', 'q=nâu', `quiz=${optionA}`, 'view=eye&show=16', 'utm_source=zalo'])(
      'is not filtered by %s: that is what the Listing is, or not the catalog’s at all', (search) => {
        expect(readListing(params(search)).isFiltered).toBe(false);
      });

    it.each(['minPrice=abc', 'rx=abc', 'replacement=daily,weekly', 'diameter=wide'])(
      'does not count the malformed %s, which narrows nothing', (search) => {
        const listing = readListing(params(search));
        expect(listing.isFiltered).toBe(false);
        expect(listing.query).toEqual({});
      });

    it.each(['color=brown', 'maxPrice=199999', 'rx=-1,-1', 'brandId=vivimoon'])('is filtered by %s', (search) => {
      expect(readListing(params(search)).isFiltered).toBe(true);
    });
  });

  describe('showAll', () => {
    it('keeps the Quiz answers or the Search words, and drops the sort and every filter', () => {
      expect(text(readListing(params(`color=brown&sort=newest&quiz=${optionA}&show=16`)).showAll)).toBe(`quiz=${optionA}`);
      expect(text(readListing(params('rx=-1,-1&q=nâu&sort=price-asc')).showAll)).toBe('q=nâu');
    });

    it('is the bare Collection otherwise', () => {
      expect(listingHref('/vi/collection/all-lenses', readListing(params('color=brown&sort=newest')).showAll))
        .toBe('/vi/collection/all-lenses');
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
  it('toggles a value into a filter’s set', () => {
    expect(text(toggleValue(params('replacement=daily'), 'replacement', 'monthly'))).toBe('replacement=daily,monthly');
    expect(text(toggleValue(params('sort=newest'), 'color', 'brown'))).toBe('sort=newest&color=brown');
  });

  it('toggles a value out, and drops the param with its last value', () => {
    expect(text(toggleValue(params('makeupStyle=pink,orange'), 'makeupStyle', 'pink'))).toBe('makeupStyle=orange');
    expect(text(toggleValue(params('makeupStyle=pink&color=brown'), 'makeupStyle', 'pink'))).toBe('color=brown');
  });

  it('adds a second Product Line to one a link arrived with', () => {
    const next = toggleValue(params('productLine=coMau'), 'productLine', 'trongSuot');
    expect(text(next)).toBe('productLine=coMau,trongSuot');
    expect(readListing(next).picked.productLine).toEqual(['coMau', 'trongSuot']);
  });

  it('starts a set over from a malformed one, which was narrowing nothing', () => {
    expect(text(toggleValue(params('replacement=daily,weekly'), 'replacement', 'monthly'))).toBe('replacement=monthly');
  });

  it('sets the price range, either end alone, or neither', () => {
    expect(text(setPriceRange(params('color=brown'), '200000', '300000'))).toBe('color=brown&minPrice=200000&maxPrice=300000');
    expect(text(setPriceRange(params('minPrice=200000&maxPrice=300000'), undefined, '199999'))).toBe('maxPrice=199999');
    expect(text(setPriceRange(params('minPrice=200000&maxPrice=300000'), undefined, undefined))).toBe('');
  });

  it('sets and clears the Rx, leaving the other filters', () => {
    expect(text(setRx(params('color=brown'), { left: -2.5, right: -3 }))).toBe('color=brown&rx=-2.5,-3');
    expect(text(clearRx(params('rx=-2.5,-3&occasion=party')))).toBe('occasion=party');
  });

  it('clears every filter, malformed ones too, and keeps the sort, the Quiz answers and the Search words', () => {
    const filters = 'color=brown&series=eyeconic&minPrice=abc&maxPrice=5&rx=-1,-1&material=Hydrogel&brandId=x'
      + '&productLine=coMau&replacement=daily&diameter=14-14&makeupStyle=pink&occasion=date';
    expect(text(clearFilters(params(`${filters}&sort=price-asc&quiz=${optionA}&q=nâu&view=eye`))))
      .toBe(`sort=price-asc&quiz=${optionA}&q=nâu&view=eye`);
  });

  it('writes a chosen sort, and nothing for the default order', () => {
    expect(text(setSort(params('color=brown'), 'newest'))).toBe('color=brown&sort=newest');
    expect(text(setSort(params('color=brown&sort=newest'), undefined))).toBe('color=brown');
  });

  it('writes a chosen card view, and nothing for Người mẫu', () => {
    expect(text(setView(params('color=brown'), 'closeUp'))).toBe('color=brown&view=closeUp');
    expect(text(setView(params('view=eye'), 'face'))).toBe('');
  });

  it('restarts the paging on a filter or sort edit', () => {
    const at = params('replacement=daily&minPrice=1&rx=-1,-1&show=16');
    for (const next of [
      toggleValue(at, 'replacement', 'monthly'), setPriceRange(at, '2', undefined), setRx(at, { left: -2, right: -2 }),
      clearRx(at), clearFilters(at), setSort(at, 'newest'),
    ]) expect(next.has('show'), text(next)).toBe(false);
  });

  it('keeps the paging through a photo switch and an auto-applied Default Rx', () => {
    expect(text(setView(params('show=16'), 'eye'))).toBe('show=16&view=eye');
    expect(text(setRx(params('show=16'), { left: -1, right: -2 }, { keepPaging: true }))).toBe('show=16&rx=-1,-2');
  });

  it('loads one more page on top of what is shown, keeping everything else', () => {
    expect(text(loadMore(params('color=brown'), PAGE_SIZE))).toBe(`color=brown&show=${PAGE_SIZE * 2}`);
    expect(text(loadMore(params('color=brown&show=16&view=eye'), 16))).toBe(`color=brown&show=${16 + PAGE_SIZE}&view=eye`);
  });

  it('never changes the params it was given', () => {
    const at = params('color=brown&show=16');
    clearFilters(at);
    expect(at.toString()).toBe('color=brown&show=16');
  });
});
