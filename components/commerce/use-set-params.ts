'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { listingHref, readListing } from '@/lib/products/listing-url';

/** The Listing the URL holds (`lib/products/listing-url.ts`), and a way to go to an edited one, keeping the scroll. */
export function useSetParams() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return {
    params,
    pathname,
    listing: readListing(params),
    navigate(next: URLSearchParams, { replace = false } = {}) {
      router[replace ? 'replace' : 'push'](listingHref(pathname, next), {
        scroll: false,
      });
    },
  };
}
