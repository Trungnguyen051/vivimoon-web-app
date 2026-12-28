'use client';
import { useRef, useState } from 'react';
import type { ApiResult } from '@/lib/api/client';

/**
 * One request at a time, for every submit in the pop-up and the sign-out confirm: a ref flips
 * synchronously, so a double press cannot send twice before `busy` re-renders. `once` answers
 * `null` to a press made while a request is in flight, and when the request itself was not sent (`useMemberRequest`).
 */
export function useOnce() {
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  async function once<T>(request: () => Promise<ApiResult<T> | null>) {
    if (inFlight.current) return null;
    inFlight.current = true;
    setBusy(true);
    const result = await request();
    inFlight.current = false;
    setBusy(false);
    return result;
  }
  return { busy, once };
}
