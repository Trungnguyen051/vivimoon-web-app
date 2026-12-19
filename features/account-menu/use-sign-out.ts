'use client';
import { useRef } from 'react';
import { useRouter } from 'next/navigation';
import { apiRequest } from '@/lib/api/client';
import { homePath, type Locale } from '@/lib/i18n/config';
import { useSessionStore } from '@/features/session/session-store';
import { showToast } from '@/features/toast/toast-store';

/**
 * "Đăng xuất" as the app signs out today (the account info page): end the session, clear the
 * store, go Home. The confirm pop-up and the one shared sign-out are #351's.
 */
export function useSignOut(locale: Locale, failed: string) {
  const router = useRouter();
  const clear = useSessionStore((s) => s.clear);
  const inFlight = useRef(false);
  return async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    const result = await apiRequest('/api/auth/logout', { method: 'POST' });
    inFlight.current = false;
    if (!result.ok) return showToast('error', failed);
    clear();
    router.push(homePath(locale));
    router.refresh();
  };
}
