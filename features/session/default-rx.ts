'use client';
import { useEffect } from 'react';
import { create } from 'zustand';
import { defaultRxSchema, type DefaultRx } from '@/lib/api/schemas/rx';
import type { User } from '@/lib/api/schemas/auth';
import { deviceStorage } from '@/lib/utils/browser-storage';
import { useSessionStore } from './session-store';
import { sessionFlag } from './session-flag';
import { useMemberRequest } from './use-member-request';

/** A guest's Default Rx lives on the device (GLOSSARY.md "Default Rx"). */
export const GUEST_RX_KEY = 'vivimoon-default-rx';

/** Shared so the sidebar, the mobile sheet and the buy box see one guest value. */
export const useGuestRxStore = create<{ rx: DefaultRx | null; loaded: boolean }>(() => ({ rx: null, loaded: false }));

function readGuestRx(): DefaultRx | null {
  try {
    // Device storage is untrusted: anything but a valid Default Rx reads as none.
    const parsed = defaultRxSchema.safeParse(JSON.parse(deviceStorage.getItem(GUEST_RX_KEY) ?? 'null'));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * The shopper's Default Rx — a member's from the account, a guest's from the device. `ready` is false until the session and the device have been read,
 * so nothing acts on a "none" that is really "not loaded yet".
 */
export function useDefaultRx() {
  const status = useSessionStore((s) => s.status);
  const memberRx = useSessionStore((s) => s.user?.defaultRx);
  const guest = useGuestRxStore();

  useEffect(() => {
    if (!useGuestRxStore.getState().loaded) useGuestRxStore.setState({ rx: readGuestRx(), loaded: true });
  }, []);

  const ready = status === 'authenticated' || (status === 'anonymous' && guest.loaded);
  const defaultRx = !ready ? null : status === 'authenticated' ? (memberRx ?? null) : guest.rx;

  return { defaultRx, ready };
}

/** A member's save on its way, which the next one waits for: each first asks who is signed in, and a late answer would let an older pick land last. */
let lastSave: Promise<unknown> = Promise.resolve();

/**
 * Saves a new Default Rx, and answers false only when that failed: when another member has signed in in a second tab, nothing is
 * saved and nothing failed (`useMemberRequest`).
 */
export function useSaveDefaultRx() {
  const status = useSessionStore((s) => s.status);
  const memberId = useSessionStore((s) => s.user?.id);
  const setUser = useSessionStore((s) => s.setUser);
  const request = useMemberRequest(memberId);

  return async (rx: DefaultRx): Promise<boolean> => {
    if (status === 'authenticated') {
      const saving = lastSave.then(() => request<User>('/api/account', { method: 'PATCH', body: { defaultRx: rx } }));
      lastSave = saving;
      const result = await saving;
      if (result?.ok) setUser(result.data);
      return result?.ok ?? true;
    }
    deviceStorage.setItem(GUEST_RX_KEY, JSON.stringify(rx));
    useGuestRxStore.setState({ rx, loaded: true });
    return true;
  };
}

/** Set by "Xoá tất cả" so the collection doesn't put a cleared Default Rx straight back this session. */
export const rxFilterCleared = sessionFlag('vivimoon-default-rx-cleared');
