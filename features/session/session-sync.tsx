'use client';
import { useEffect } from 'react';
import { apiRequest } from '@/lib/api/client';
import { useSessionStore, type SessionUser } from './session-store';

/**
 * Hydrates the session store once per mount from the httpOnly cookie, which
 * JavaScript cannot read directly. Renders nothing.
 */
export function SessionSync() {
  const setUser = useSessionStore((s) => s.setUser);

  useEffect(() => {
    let cancelled = false;
    const asked = useSessionStore.getState();
    apiRequest<{ user: SessionUser | null }>('/api/auth/session').then((result) => {
      // A sign-in or a sign-out since then is newer than this answer.
      if (cancelled || useSessionStore.getState() !== asked) return;
      if (result.ok) setUser(result.data.user);
      // Drawn signed out, but not remembered: a failed check says nothing about the shopper.
      else useSessionStore.setState({ user: null, status: 'anonymous' });
    });
    return () => { cancelled = true; };
  }, [setUser]);

  return null;
}
