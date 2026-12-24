'use client';
import { Suspense, useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import Script from 'next/script';
import { trackPageView } from './analytics';
import { useConsentGranted } from './consent';

function PageViews() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  useEffect(trackPageView, [pathname, search]);
  return null;
}

/**
 * Google's script and the one sender of page views; nothing without a measurement ID, nor before the shopper agrees (#552).
 * Mounted once, by the document.
 */
export function GoogleTag() {
  const id = process.env.NEXT_PUBLIC_GA_ID;
  const granted = useConsentGranted();
  useEffect(() => {
    if (!id || granted || !window.dataLayer) return;
    // Agreed and taken back: a loaded script cannot be taken out, so the page is loaded anew without it. Google's own off switch
    // is for what the script would send as the page closes; its documents do not say that it works this late.
    Object.assign(window, { [`ga-disable-${id}`]: true });
    window.location.reload();
  }, [id, granted]);
  if (!id || !granted) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} />
      {/* Reads the query, so it needs its own boundary to keep pages static. */}
      <Suspense>
        <PageViews />
      </Suspense>
    </>
  );
}
