/** The session cookie's name and how long a sign-in lasts, apart from `cookie.ts`, which signs it with Node's crypto and so cannot reach the browser. */
export const SESSION_COOKIE = 'vivimoon_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
