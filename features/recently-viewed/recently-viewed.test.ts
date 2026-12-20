import { describe, it, expect, beforeEach } from 'vitest';
import { LISTING_PAGE_SIZE } from '@/lib/api/schemas/catalog';
import { RECENTLY_VIEWED_KEY, RECENTLY_VIEWED_MAX, readRecentlyViewed, recordViewed } from './recently-viewed';

/** Spec #384, "Recently Viewed": the store on the device, newest first, each id once, at most 8. */
describe('the Recently Viewed store', () => {
  beforeEach(() => localStorage.clear());

  it('is empty on a device that has viewed nothing', () => {
    expect(readRecentlyViewed()).toEqual([]);
  });

  it('keeps the ids newest first, across reads', () => {
    recordViewed('a');
    recordViewed('b');
    recordViewed('c');
    expect(readRecentlyViewed()).toEqual(['c', 'b', 'a']);
  });

  it('holds each id once, moving a viewed-again id to the front', () => {
    for (const id of ['a', 'b', 'c', 'a']) recordViewed(id);
    expect(readRecentlyViewed()).toEqual(['a', 'c', 'b']);
  });

  it(`keeps at most ${RECENTLY_VIEWED_MAX}, dropping the oldest`, () => {
    expect(RECENTLY_VIEWED_MAX).toBe(8);
    // The row reads every remembered lens in one page of `GET /api/products?ids=`.
    expect(RECENTLY_VIEWED_MAX).toBeLessThanOrEqual(LISTING_PAGE_SIZE);
    for (let i = 1; i <= 10; i++) recordViewed(`p${i}`);
    expect(readRecentlyViewed()).toEqual(['p10', 'p9', 'p8', 'p7', 'p6', 'p5', 'p4', 'p3']);
  });

  it.each([
    ['not JSON', '{oops'],
    ['an object', '{"a":1}'],
    ['a string', '"p1"'],
    ['null', 'null'],
  ])('reads storage that is %s as empty', (_name, stored) => {
    localStorage.setItem(RECENTLY_VIEWED_KEY, stored);
    expect(readRecentlyViewed()).toEqual([]);
  });

  it('reads a list holding anything but strings as empty', () => {
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(['p1', 2, null]));
    expect(readRecentlyViewed()).toEqual([]);
  });

  it('starts afresh over untrusted storage when recording', () => {
    localStorage.setItem(RECENTLY_VIEWED_KEY, '{oops');
    recordViewed('p1');
    expect(readRecentlyViewed()).toEqual(['p1']);
  });
});
