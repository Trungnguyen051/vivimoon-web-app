'use client';
import { useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { setListAsked } from '@/components/layout/arrive';
import { listingHref, readListing } from '@/lib/products/listing-url';

/** The address `navigate` last asked for, until an address lands: the router says nothing of one on its way. A push is a step for Back. */
let asked: { search: string; isStep: boolean } | null = null;
/** The parts on screen that read the address here. They share the page's one Suspense boundary (`loading.tsx`), so an address lands in all of them at once; one under a boundary of its own would break that. */
let parts = 0;

/** The params of a filter, a sort, a view or a saved power whose list has not arrived, or null. Another navigation now would drop it. */
export const listingUnderWay = () => asked?.search ?? null;

/**
 * The Listing the URL holds (`lib/products/listing-url.ts`), and a way to go to an edited one, keeping the scroll. An edit starts from the
 * address on its way when there is one, not from the one on screen (`params`): the choice before it would be lost (B2). A push dims the
 * list until its answer lands; a replace (a picture view, a saved power put on) does not, unless it goes along with a push on its way.
 */
export function useSetParams() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const search = params.toString();
  // On the way out, not on arrival: a part that asks as it mounts is heard by the ones that mount after it. Only when all go at once, as they
  // do when an address lands: one that goes alone (the power box, by its X) leaves the choice on its way.
  useEffect(() => {
    parts++;
    return () => { if (--parts === 0) asked = null; };
  }, [search]);
  return {
    params,
    pathname,
    listing: readListing(params),
    navigate(edit: (latest: URLSearchParams) => URLSearchParams, { replace = false } = {}) {
      const isStep = !replace || asked?.isStep === true;
      const next = edit(new URLSearchParams(asked?.search ?? search));
      // The address on screen again asks for no list, and drops the one on its way.
      asked = next.toString() === search ? null : { search: next.toString(), isStep };
      setListAsked(asked !== null && isStep);
      router[isStep ? 'push' : 'replace'](listingHref(pathname, next), {
        scroll: false,
      });
    },
  };
}
