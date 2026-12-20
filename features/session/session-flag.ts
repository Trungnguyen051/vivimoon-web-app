'use client';
import { useSyncExternalStore } from 'react';

export type SessionFlag = ReturnType<typeof sessionFlag>;

/**
 * An on/off mark that lasts the visit (session storage), with who to tell when it changes.
 * Storage that is blocked (private mode) reads as off and is never thrown from.
 */
export function sessionFlag(key: string) {
  const listeners = new Set<() => void>();
  return {
    get(): boolean {
      try {
        return sessionStorage.getItem(key) === '1';
      } catch {
        return false;
      }
    },
    set(on: boolean) {
      try {
        if (on) sessionStorage.setItem(key, '1');
        else sessionStorage.removeItem(key);
      } catch {
        // Storage blocked: the mark is lost at the next page, which every caller can live with.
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
