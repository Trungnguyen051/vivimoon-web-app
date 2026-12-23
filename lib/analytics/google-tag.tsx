'use client';
import { Suspense, useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import Script from 'next/script';
import { trackPageView } from './analytics';

function PageViews() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  useEffect(trackPageView, [pathname, search]);
  return null;
}

/** Google's script and the one sender of page views. Mounted once, by the document, when there is a measurement ID. */
export function GoogleTag({ id }: { id: string }) {
  return (
    <>
      <Script id="google-tag" src={`https://www.googletagmanager.com/gtag/js?id=${id}`} />
      {/* Reads the query, so it needs its own boundary to keep pages static. */}
      <Suspense>
        <PageViews />
      </Suspense>
    </>
  );
}
