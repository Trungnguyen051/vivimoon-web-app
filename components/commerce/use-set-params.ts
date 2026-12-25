'use client';
import { useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { setListAsked } from '@/components/layout/arrive';
import { listingHref, readListing } from '@/lib/products/listing-url';

/** The address `navigate` last asked for, until an address lands: the router says nothing of one on its way. */
let asked: string | null = null;

/** The params of a filter, a sort, a view or a saved power whose list has not arrived, or null. Another navigation now would drop it. */
export const listingUnderWay = () => asked;

/**
 * The Listing the URL holds (`lib/products/listing-url.ts`), and a way to go to an edited one, keeping the scroll. A push dims the list
 * until its answer lands; a replace (a picture view, a saved power put on) does not.
 */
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
      // The address on screen again asks for no list, and drops the one on its way.
      asked = next.toString() === search ? null : next.toString();
      setListAsked(asked !== null && !replace);
      router[replace ? 'replace' : 'push'](listingHref(pathname, next), {
        scroll: false,
      });
    },
  };
}
