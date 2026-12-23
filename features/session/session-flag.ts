'use client';
import { useSyncExternalStore } from 'react';
import { visitStorage } from '@/lib/utils/browser-storage';

export type SessionFlag = ReturnType<typeof sessionFlag>;

/**
 * An on/off mark that lasts the visit (session storage), with who to tell when it changes.
 * With storage blocked it holds until a reload; storage that fails on a read or a write reads as off and is never thrown from.
 */
export function sessionFlag(key: string) {
  const listeners = new Set<() => void>();
  return {
    get(): boolean {
      try {
        return visitStorage.getItem(key) === '1';
      } catch {
        return false;
      }
    },
    set(on: boolean) {
      try {
        if (on) visitStorage.setItem(key, '1');
        else visitStorage.removeItem(key);
      } catch {
        // The write failed (storage full): the mark is lost, which every caller can live with.
      }
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}

/** Whether the flag is on, following its changes. The server cannot see session storage and says off. */
export function useSessionFlag(flag: SessionFlag): boolean {
  return useSyncExternalStore(flag.subscribe, flag.get, () => false);
}
