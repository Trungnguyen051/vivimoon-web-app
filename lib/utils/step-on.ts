import type { useRouter } from 'next/navigation';

/**
 * Call it before a request, and the result with the next address after it: that page takes this one's place in the history (#566).
 * A shopper who has pressed Back meanwhile stands on another page, which keeps its own place.
 */
export function stepOnFrom(router: ReturnType<typeof useRouter>) {
  const from = window.location.pathname;
  return (to: string) => (window.location.pathname === from ? router.replace(to) : router.push(to));
}
