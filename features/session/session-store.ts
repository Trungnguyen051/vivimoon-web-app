'use client';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import type { DefaultRx } from '@/lib/api/schemas/rx';
import { deviceStorage } from '@/lib/utils/browser-storage';

export interface SessionUser {
  id: string;
  name: string;
  phone: string;
  email?: string;
  avatarUrl?: string;
  /** The birthday on file; the Account Menu shows its birthday banner while there is none. */
  dob?: string;
  /** What a greeting calls the member, when the API supplies one; the full name otherwise. */
  shortName?: string;
  defaultRx?: DefaultRx;
}

/** `unknown` means the session has not been checked yet, so the header can
 *  render a neutral placeholder instead of flashing a signed-out state. */
export type SessionStatus = 'unknown' | 'authenticated' | 'anonymous';

interface SessionStore {
  user: SessionUser | null;
  status: SessionStatus;
  setUser: (user: SessionUser | null) => void;
  clear: () => void;
}

const SIGNED_IN_KEY = 'vivimoon-signed-in';
/** Leaves a yes or a no on the device for the next load's first drawing (`useExpectedStatus`), and nothing of the member. */
const remember = (signedIn: boolean) => deviceStorage.setItem(SIGNED_IN_KEY, signedIn ? '1' : '0');

/**
 * Not persisted, but for that yes or no. The httpOnly session cookie is the source of truth; this is a
 * render convenience hydrated from GET /api/auth/session.
 */
export const useSessionStore = create<SessionStore>((set) => ({
  user: null,
  status: 'unknown',
  setUser: (user) => {
    remember(user !== null);
    set({ user, status: user ? 'authenticated' : 'anonymous' });
  },
  clear: () => {
    remember(false);
    set({ user: null, status: 'anonymous' });
  },
}));

const never = () => () => {};

/**
 * The session's status, and until it is checked what this device was left as (#604): what to draw first, so that nothing moves when
 * the check agrees. A hint, never a permission: what only a member may see or do reads the store's `status`. Still `unknown` on the
 * server, and where nothing is remembered (a first visit, storage blocked).
 */
export function useExpectedStatus(): SessionStatus {
  const status = useSessionStore((s) => s.status);
  // Written only together with `status`, so there is no change of its own to follow.
  const remembered = useSyncExternalStore(never, () => deviceStorage.getItem(SIGNED_IN_KEY), () => null);
  if (status !== 'unknown' || remembered === null) return status;
  return remembered === '1' ? 'authenticated' : 'anonymous';
}
