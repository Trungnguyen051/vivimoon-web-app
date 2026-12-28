'use client';
import { useEffect } from 'react';
import { useCartStore } from './cart-store';

/**
 * Loads the persisted cart on mount, and again whenever another tab has changed it: a change here would else write this tab's older copy
 * over the other's. The store uses `skipHydration` to avoid an SSR/client mismatch, so nothing is read from storage until this runs.
 * Renders nothing — mirrors features/session/session-sync.tsx.
 */
export function CartHydrator() {
  useEffect(() => {
    void useCartStore.persist.rehydrate();
    // The browser sends it to the other tabs only, never to the one that wrote. No key: the whole storage was cleared.
    const onStorage = ({ key }: StorageEvent) => {
      if (key === null || key === useCartStore.persist.getOptions().name) void useCartStore.persist.rehydrate();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  return null;
}
