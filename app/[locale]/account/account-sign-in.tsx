'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { homePath, type Locale } from '@/lib/i18n/config';
import { openAuth } from '@/features/auth/auth-store';
import { useSessionStore } from '@/features/session/session-store';

/**
 * @summary Opens the sign-in pop-up over the signed-out account frame; only the account layout mounts it, so anywhere else call `openAuth` instead.
 *
 * Opens the pop-up on sign-in over the signed-out account frame (spec #343). Closing it leaves for
 * Home; signing in refreshes this address, which then renders with the session. The layout
 * stays mounted between account pages, and a page change closes the pop-up, so it opens again
 * on each account page reached (Back or Forward while signed out).
 */
export function AccountSignIn({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  // The session ended while browsing (#612): the layout's own read says so, and the header must too. Once, so a sign-in after it stays.
  useEffect(() => {
    const session = useSessionStore.getState();
    if (session.status === 'authenticated') session.clear();
  }, []);
  useEffect(() => openAuth('sign-in', { leaveTo: homePath(locale) }), [locale, pathname]);
  return null;
}
