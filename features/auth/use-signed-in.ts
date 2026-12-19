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
 * How every way into an account ends (spec #343, "Success"): the session store is set, the
 * pop-up closes, the green toast shows, and the page refreshes so its server-rendered parts turn
 * signed-in; with a `next` on this site, the shopper is taken there instead. Router moves only,
 * so the toast survives them (#344).
 */
export function useSignedIn() {
  const router = useRouter();
  return (user: User, message: string) => {
    const target = useAuthStore.getState().next;
    useSessionStore.getState().setUser(user);
    useAuthStore.getState().close();
    showToast('success', message);
    const path = target ? sitePath(target) : undefined;
    if (path) router.push(path);
    else router.refresh();
  };
}
