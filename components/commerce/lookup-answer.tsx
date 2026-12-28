'use client';
import { useEffect, useRef } from 'react';
import { sessionFlag } from '@/features/session/session-flag';

/** Set as `OrderLookupForm` is sent, for the page the browser then loads: an address with a code in it does not say how it was opened. */
export const lookupSent = sessionFlag('vivimoon-order-lookup-sent');

/**
 * What an Order Lookup answers, under the form: the first `h2` in it takes the focus when it answers a search just sent, so the browser
 * brings it into view and a screen reader reads it (B11). Not when the page was opened from a link with the code in it, nor on a reload:
 * the shopper then starts at the top.
 *
 * @summary Wraps the answer of an order lookup and moves focus to its heading after a search.
 */
export function LookupAnswer({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!lookupSent.get()) return;
    lookupSent.set(false);
    ref.current?.querySelector('h2')?.focus();
  }, []);
  return <div ref={ref}>{children}</div>;
}
