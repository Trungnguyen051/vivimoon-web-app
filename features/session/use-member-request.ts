'use client';
import { useRouter } from 'next/navigation';
import { apiRequest, type ApiResult } from '@/lib/api/client';
import { useSessionStore, type SessionUser } from './session-store';

/**
 * `apiRequest` for what is on screen for one member, `memberId`: it first asks who is signed in now. A second tab shares the cookie and
 * tells this one nothing, so a save here would go into another member's account. When it is another member, nothing is sent and the
 * answer is `null`: the store and the page learn who it is, and what was theirs before starts afresh. With no `memberId` (a guest) it
 * asks nothing.
 */
export function useMemberRequest(memberId: string | undefined) {
  const router = useRouter();
  return async <T>(...request: Parameters<typeof apiRequest>): Promise<ApiResult<T> | null> => {
    if (memberId) {
      const session = await apiRequest<{ user: SessionUser | null }>('/api/auth/session');
      if (!session.ok) return session;
      const { user } = session.data;
      // Nobody signed in: a request for the account is refused, which opens the sign-in pop-up, and an order goes out as a guest's.
      if (user && user.id !== memberId) {
        useSessionStore.getState().setUser(user);
        router.refresh();
        return null;
      }
    }
    return apiRequest<T>(...request);
  };
}
