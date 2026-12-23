'use client';
import { useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { listingHref, readListing } from '@/lib/products/listing-url';

/** The address `navigate` last asked for, until an address lands: the router says nothing of one on its way. */
let asked: string | null = null;

/** Whether a filter, a sort or a view was picked and its list has not arrived. Another navigation now would drop it. */
export const listingUnderWay = () => asked !== null;

/** The Listing the URL holds (`lib/products/listing-url.ts`), and a way to go to an edited one, keeping the scroll. */
export function useSetParams() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const search = params.toString();
  // On the way out, not on arrival: a part that asks as it mounts is heard by the ones that mount after it.
  useEffect(() => () => { asked = null; }, [search]);
  return {
    params,
    pathname,
    listing: readListing(params),
    navigate(next: URLSearchParams, { replace = false } = {}) {
      if (next.toString() !== search) asked = next.toString();
      router[replace ? 'replace' : 'push'](listingHref(pathname, next), {
        scroll: false,
      });
    },
  };
}
