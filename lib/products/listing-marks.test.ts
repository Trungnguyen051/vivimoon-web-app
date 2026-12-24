import { afterEach, describe, expect, it, vi } from 'vitest';
import { cookies } from 'next/headers';
import { sessionCookieOptions } from '@/lib/auth/cookie';
import { LISTING_PAGE_SIZE, LISTING_PAGE_SIZE_MAX } from '@/lib/api/schemas/catalog';
import {
  browserMarks, clearQuizClosed, DESKTOP_COOKIE, FILTERS_HIDDEN_COOKIE, listingSize, markDesktop, markFiltersHidden, markQuizClosed, pageAtSize,
  QUIZ_CLOSED_COOKIE, readListingMarks, type ListingMarks,
} from './listing-marks';

vi.mock('next/headers', () => import('@/tests/browser-cookies'));

const NONE: ListingMarks = { quizClosed: false, filtersHidden: false, desktop: false };
const COOKIES = [['quizClosed', QUIZ_CLOSED_COOKIE], ['filtersHidden', FILTERS_HIDDEN_COOKIE], ['desktop', DESKTOP_COOKIE]] as const;

/** The reader, given one cookie as the server's jar gives it. */
const read = (cookie: string, value: string | undefined) =>
  readListingMarks({ get: (name) => (name === cookie && value !== undefined ? { value } : undefined) });

describe('the product list’s marks (spec #526, answers 21 and 22)', () => {
  afterEach(() => {
    for (const [, cookie] of COOKIES) document.cookie = `${cookie}=; path=/; max-age=0`;
    vi.restoreAllMocks();
  });

  it.each(COOKIES)('reads each mark from its own cookie (%s)', (mark, cookie) => {
    expect(read(cookie, '1')).toEqual({ ...NONE, [mark]: true });
  });

  it.each(COOKIES.flatMap(([, cookie]) => [undefined, '', '0', 'true', '11', ' 1', '%31', '{"a":1}'].map((value) => [cookie, value] as const)))(
    'reads a missing or malformed cookie (%s, %j) as its default, which is a page of 8', (cookie, value) => {
      expect(read(cookie, value)).toEqual(NONE);
      expect(listingSize(read(cookie, value))).toBe(LISTING_PAGE_SIZE);
    });

  it.each([true, false])('the server reads what the browser wrote, until it is cleared (member: %s)', async (member) => {
    markQuizClosed(member);
    expect(readListingMarks(await cookies())).toEqual({ ...NONE, quizClosed: true });
    clearQuizClosed();
    expect(readListingMarks(await cookies())).toEqual(NONE);
  });

  it('the server and the browser read what the filter button and the width wrote', async () => {
    markFiltersHidden(true);
    markDesktop(true);
    expect(readListingMarks(await cookies())).toEqual({ ...NONE, filtersHidden: true, desktop: true });
    expect(browserMarks()).toEqual({ ...NONE, filtersHidden: true, desktop: true });
    markFiltersHidden(false);
    markDesktop(false);
    expect(readListingMarks(await cookies())).toEqual(NONE);
    expect(browserMarks()).toEqual(NONE);
  });

  it('lasts as long as the sign-in for a member, and ends with the browser for a guest', () => {
    const written = vi.spyOn(document, 'cookie', 'set');
    markQuizClosed(true);
    expect(written.mock.lastCall![0]).toMatch(new RegExp(`; max-age=${sessionCookieOptions().maxAge}$`));
    markQuizClosed(false);
    expect(written.mock.lastCall![0]).not.toMatch(/max-age|expires/i);
  });

  it('hides the filters until the browser is closed, and the width outlasts the other two', () => {
    const written = vi.spyOn(document, 'cookie', 'set');
    markFiltersHidden(true);
    expect(written.mock.lastCall![0]).not.toMatch(/max-age|expires/i);
    markDesktop(false);
    expect(Number(/max-age=(\d+)$/.exec(written.mock.lastCall![0])![1])).toBeGreaterThan(sessionCookieOptions().maxAge);
  });

  it('writes every mark for the whole site, not for the page that writes it', () => {
    const written = vi.spyOn(document, 'cookie', 'set');
    for (const write of [() => markQuizClosed(true), clearQuizClosed, () => markFiltersHidden(true), () => markFiltersHidden(false), () => markDesktop(true)]) {
      write();
      expect(written.mock.lastCall![0]).toMatch(/; path=\/; samesite=lax/);
    }
  });

  // [card closed, filters hidden, desktop, lenses], every mix (spec #526, answer 22).
  it.each([
    [false, false, true, 8], [true, false, true, 9], [false, true, true, 11], [true, true, true, 12],
    [false, false, false, 8], [true, false, false, 8], [false, true, false, 8], [true, true, false, 8],
  ])('sizes the page: card closed %s, filters hidden %s, desktop %s: %i lenses', (quizClosed, filtersHidden, desktop, size) => {
    expect(listingSize({ quizClosed, filtersHidden, desktop })).toBe(size);
  });

  it.each([[1, 8, 11, 1], [2, 8, 11, 1], [3, 8, 11, 2], [3, 8, 12, 2], [2, 11, 8, 2], [3, 12, 8, 4], [4, 9, 8, 4], [10, 9, 8, 11]])(
    'page %i at %i lenses is, at %i, page %i', (page, from, to, moved) => expect(pageAtSize(page, from, to)).toBe(moved));

  it('the page moved to holds the first lens of the old one, for every size and page up to the last', () => {
    const total = 97;
    const sizes = Array.from({ length: LISTING_PAGE_SIZE_MAX - LISTING_PAGE_SIZE + 1 }, (_, i) => LISTING_PAGE_SIZE + i);
    for (const from of sizes) for (const to of sizes) {
      for (let page = 1; page <= Math.ceil(total / from); page++) {
        const first = (page - 1) * from;
        const moved = pageAtSize(page, from, to);
        expect((moved - 1) * to).toBeLessThanOrEqual(first);
        expect(moved * to).toBeGreaterThan(first);
        expect(moved).toBeLessThanOrEqual(Math.ceil(total / to));
      }
    }
  });
});
