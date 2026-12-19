'use client';
import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { openAuth } from './auth-store';
import { NEXT_PARAM, OPENER_PARAM, isOpenerStep } from './opener';

/**
 * @summary Opens the pop-up on the step an old sign-in address sent to Home, then clears the query; mounted once beside `AuthPopup`, so never mount it again; to open the pop-up yourself call `openAuth`.
 *
 * Reads `?auth=<step>&next=…` once each time it appears (a full load or a move inside the app),
 * opens that step with `next`, and takes both out of the address, so the pop-up has no address.
 */
export function AuthOpener() {
  const searchParams = useSearchParams();
  useEffect(() => {
    const step = searchParams.get(OPENER_PARAM);
    if (!isOpenerStep(step)) return;
    openAuth(step, { next: searchParams.get(NEXT_PARAM) ?? undefined });
    const url = new URL(window.location.href);
    url.searchParams.delete(OPENER_PARAM);
    url.searchParams.delete(NEXT_PARAM);
    window.history.replaceState(null, '', url);
  }, [searchParams]);
  return null;
}
