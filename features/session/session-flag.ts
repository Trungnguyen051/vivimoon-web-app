'use client';
import { useSyncExternalStore } from 'react';
import { visitStorage } from '@/lib/utils/browser-storage';

export type SessionFlag = ReturnType<typeof sessionFlag>;

/**
 * An on/off mark that lasts the visit (session storage), with who to tell when it changes.
 * With storage blocked or full it holds until a reload.
 */
export function sessionFlag(key: string) {
  const listeners = new Set<() => void>();
  return {
    get(): boolean {
      return visitStorage.getItem(key) === '1';
    },
    set(on: boolean) {
      if (on) visitStorage.setItem(key, '1');
      else visitStorage.removeItem(key);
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
