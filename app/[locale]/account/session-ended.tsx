'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/features/session/session-store';

/**
 * @summary What an account page, or a layout under the account's, returns when its read says "signed out"; it draws nothing, and the account layout then shows the signed-out frame.
 *
 * Next keeps the account layout on a tap inside it, so a session that ended while browsing is first seen by the page (#612).
 * This forgets the member and has everything read again, which also drops the member's pages the browser holds for Back. The layout
 * then draws `AccountSignIn` in the page's place, so this is gone and cannot refresh twice. A page loaded signed out never mounts it.
 */
export function SessionEnded() {
  const router = useRouter();
  useEffect(() => {
    useSessionStore.getState().clear();
    router.refresh();
  }, [router]);
  return null;
}
