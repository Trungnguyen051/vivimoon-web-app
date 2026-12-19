'use client';
import { useEffect } from 'react';
import { homePath, type Locale } from '@/lib/i18n/config';
import { openAuth } from '@/features/auth/auth-store';

/**
 * @summary Opens the sign-in pop-up over the signed-out account frame; only the account layout mounts it, so anywhere else call `openAuth` instead.
 *
 * Opens the pop-up on sign-in over the signed-out account frame (spec #343). Closing it leaves for
 * Home; signing in refreshes this address, which then renders with the session.
 */
export function AccountSignIn({ locale }: { locale: Locale }) {
  useEffect(() => openAuth('sign-in', { leaveTo: homePath(locale) }), [locale]);
  return null;
}
