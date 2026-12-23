import { LISTING_PAGE_SIZE } from '@/lib/api/schemas/catalog';
import { SESSION_MAX_AGE_SECONDS } from '@/lib/auth/session-cookie';

/**
 * What decides the product list's look and size that its address does not hold (ADR 0036): cookies the browser writes, and the
 * server reads before it draws the list, so the first HTML is already right.
 */
export const QUIZ_CLOSED_COOKIE = 'vivimoon-quiz-closed';
export const FILTERS_HIDDEN_COOKIE = 'vivimoon-filters-hidden';
export const DESKTOP_COOKIE = 'vivimoon-desktop';

type Jar = { get(name: string): { value: string } | undefined };

/** The marks in a request's cookies; a missing or malformed one reads as its default: the card and the filters show, on a phone. */
export const readListingMarks = (cookies: Jar) => {
  const on = (name: string) => cookies.get(name)?.value === '1';
  return { quizClosed: on(QUIZ_CLOSED_COOKIE), filtersHidden: on(FILTERS_HIDDEN_COOKIE), desktop: on(DESKTOP_COOKIE) };
};
export type ListingMarks = ReturnType<typeof readListingMarks>;

/** The marks this browser's next request will carry. */
export const browserMarks = (): ListingMarks => readListingMarks({
  get: (name) => {
    const pair = document.cookie.split('; ').find((p) => p.startsWith(`${name}=`));
    return pair === undefined ? undefined : { value: pair.slice(name.length + 1) };
  },
});

/** How many lenses fill the list: on desktop three rows of three or four tiles, one of them the quiz card's; on a phone always 8. */
export const listingSize = ({ quizClosed, filtersHidden, desktop }: ListingMarks) =>
  desktop ? 3 * (filtersHidden ? 4 : 3) - (quizClosed ? 0 : 1) : LISTING_PAGE_SIZE;

/** The page that, at a new size, holds the first lens of a page at the old one. */
export const pageAtSize = (page: number, oldSize: number, newSize: number) => Math.floor(((page - 1) * oldSize) / newSize) + 1;

const write = (name: string, value: string, maxAge?: number) => {
  document.cookie = `${name}=${value}; path=/; samesite=lax${maxAge === undefined ? '' : `; max-age=${maxAge}`}`;
};

/**
 * The quiz card's X. A guest's mark ends with the browser, a member's lasts as long as a sign-in; `startSession` deletes both.
 * shortcut: Safari keeps a cookie written by script 7 days at most; write it from a route handler if members there see the card too soon.
 */
export const markQuizClosed = (member: boolean) => write(QUIZ_CLOSED_COOKIE, '1', member ? SESSION_MAX_AGE_SECONDS : undefined);

/** Brings the quiz card back. */
export const clearQuizClosed = () => write(QUIZ_CLOSED_COOKIE, '', 0);

/** "Ẩn bộ lọc" holds until the browser is closed; "Hiện bộ lọc" takes it back. */
export const markFiltersHidden = (hidden: boolean) => (hidden ? write(FILTERS_HIDDEN_COOKIE, '1') : write(FILTERS_HIDDEN_COOKIE, '', 0));

/** Which side of the kit's `lg` the screen is on. It outlasts the other two marks: the size needs it only once one of them is set. */
export const markDesktop = (desktop: boolean) => write(DESKTOP_COOKIE, desktop ? '1' : '0', 365 * 24 * 60 * 60);

/** Whether this browser keeps marks at all, told by the width's, which the list writes as it mounts: Chromium's `navigator.cookieEnabled` says yes with cookies blocked. */
export const marksKept = () => document.cookie.includes(`${DESKTOP_COOKIE}=`);
