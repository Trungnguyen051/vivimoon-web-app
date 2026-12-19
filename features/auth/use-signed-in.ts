'use client';
import { useRouter } from 'next/navigation';
import type { User } from '@/lib/api/schemas/auth';
import { useSessionStore } from '@/features/session/session-store';
import { showToast } from '@/features/toast/toast-store';
import { useAuthStore } from './auth-store';

/** `next` as a path on this site, or `undefined` for anything that would leave it (`//evil.example`, `javascript:`). */
export function sitePath(next: string): string | undefined {
  try {
    const url = new URL(next, window.location.origin);
    return url.origin === window.location.origin ? `${url.pathname}${url.search}${url.hash}` : undefined;
  } catch {
    return undefined;
  }
}

/**
 * How the pop-up is left once the account exists: it closes, and the page refreshes so its
 * server-rendered parts turn signed-in; with a `next` on this site, the shopper is taken there
 * instead. Router moves only, so a toast set just before survives them (#344).
 */
export function useLeave() {
  const router = useRouter();
  return () => {
    const target = useAuthStore.getState().next;
    useAuthStore.getState().close();
    const path = target ? sitePath(target) : undefined;
    if (path) router.push(path);
    else router.refresh();
  };
}

/**
 * How a sign-in ends (spec #343, "Success"): the session store is set, the green toast shows, and
 * the pop-up is left as `useLeave` leaves it.
 */
export function useSignedIn() {
  const leave = useLeave();
  return (user: User, message: string) => {
    useSessionStore.getState().setUser(user);
    showToast('success', message);
    leave();
  };
}
