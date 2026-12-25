import { notFound } from 'next/navigation';
import { fetchViaSelf } from '@/lib/api/server-fetch';
import type { ApiResult } from '@/lib/api/client';

/**
 * An account read, through the same-origin route handler: only that round-trip sees what another
 * route handler mutated into the mock's store (ADR-0002, `fetchViaSelf`). `null` when the API knows no session: an account page then returns `SessionEnded`, and the
 * layout shows the signed-out frame with the pop-up, never a sign-in address (spec #343). Any other failure
 * goes to the error boundary.
 */
export async function readAccount<T>(path: string): Promise<T | null> {
  const result = (await (await fetchViaSelf(path)).json()) as ApiResult<T>;
  if (result.ok) return result.data;
  if (result.error.code === 'unauthorized') return null;
  if (result.error.code === 'not_found') notFound();
  throw new Error(result.error.message);
}
