'use client';
import type { ApiError } from './schemas/common';
import { homePath, isLocale } from '@/lib/i18n/config';
import { useSessionStore } from '@/features/session/session-store';
import { openAuth } from '@/features/auth/auth-store';

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

const INTERNAL: ApiError = {
  code: 'internal',
  message: 'Something went wrong. Please try again.',
};

/**
 * An answer can land while the browser dispatches an `input` event, and React draws at once what is set within one. In the gap
 * between a keystroke's write and React hearing of it, that puts the old value back over the typed text (#658). A task of its own is
 * not within it. A message, not a timer: browsers slow the timers of a hidden tab.
 */
const ownTask = () => new Promise<void>((resolve) => {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => {
    port1.close();
    resolve();
  };
  port2.postMessage(null);
});

/**
 * Browser-side call to our own route handlers. Returns the envelope instead of
 * throwing, so forms branch on `result.ok` rather than wrapping every call in
 * try/catch. Server Components do not use this — they import the resource
 * module directly.
 */
export async function apiRequest<T>(
  path: string,
  init: Omit<RequestInit, 'body'> & { body?: unknown } = {},
): Promise<ApiResult<T>> {
  const { body, headers, ...rest } = init;
  try {
    // eslint-disable-next-line no-restricted-globals -- This is apiRequest, the browser's only fetch.
    const json: unknown = await fetch(path, {
      ...rest,
      credentials: 'same-origin', // the session cookie rides on this
      headers: { 'content-type': 'application/json', ...(headers as Record<string, string>) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }).then((response) => response.json()).finally(ownTask);
    if (
      typeof json === 'object' && json !== null && 'ok' in json &&
      typeof (json as { ok: unknown }).ok === 'boolean'
    ) {
      const result = json as ApiResult<T>;
      if (!result.ok && result.error.code === 'unauthorized') sessionEnded(path);
      return result;
    }
    return { ok: false, error: INTERNAL };
  } catch {
    // Network failure, or a non-JSON body such as an HTML error page.
    return { ok: false, error: INTERNAL };
  }
}

/**
 * A session that ends mid-task (spec #343, "Entry points"): the store still says signed in, so
 * clear it and open sign-in over the page; the caller shows its own failure as well. A guest's
 * request, or the auth routes' own refusals, open nothing. Closing on an account address goes
 * Home, as the signed-out account frame does (#354).
 */
function sessionEnded(path: string) {
  const session = useSessionStore.getState();
  if (path.startsWith('/api/auth/') || session.status !== 'authenticated') return;
  session.clear();
  const [, locale, area] = window.location.pathname.split('/');
  openAuth('sign-in', { leaveTo: area === 'account' && isLocale(locale) ? homePath(locale) : undefined });
}
