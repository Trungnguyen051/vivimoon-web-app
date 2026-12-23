import { SESSION_MAX_AGE_SECONDS } from '@/lib/auth/session-cookie';

/**
 * What the shopper did to the product list that its address does not hold (ADR 0036): cookies the browser writes, and the
 * server reads before it draws the list, so the first HTML is already right.
 */
export const QUIZ_CLOSED_COOKIE = 'vivimoon-quiz-closed';

/** The marks in a request's cookies; a missing or malformed one reads as its default. */
export const readListingMarks = (cookies: { get(name: string): { value: string } | undefined }) => ({
  quizClosed: cookies.get(QUIZ_CLOSED_COOKIE)?.value === '1',
});

/**
 * The quiz card's X. A guest's mark ends with the browser, a member's lasts as long as a sign-in; `startSession` deletes both.
 * shortcut: Safari keeps a cookie written by script 7 days at most; write it from a route handler if members there see the card too soon.
 */
export function markQuizClosed(member: boolean) {
  document.cookie = `${QUIZ_CLOSED_COOKIE}=1; path=/; samesite=lax${member ? `; max-age=${SESSION_MAX_AGE_SECONDS}` : ''}`;
}

/** Brings the quiz card back. */
export function clearQuizClosed() {
  document.cookie = `${QUIZ_CLOSED_COOKIE}=; path=/; max-age=0`;
}
