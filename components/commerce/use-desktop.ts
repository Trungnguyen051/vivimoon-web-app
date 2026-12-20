'use client';
import { useSyncExternalStore } from 'react';
import { LG_UP } from '@/lib/utils/breakpoints';

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(LG_UP);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/**
 * The kit's desktop, `lg` and up, where quick-add opens as a Dialog rather than a bottom Sheet
 * (spec #384). The server can't know the width, so it renders as desktop; while closed, the Dialog
 * and the Sheet render the same.
 */
export function useDesktop(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(LG_UP).matches, () => true);
}
