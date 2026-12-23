import { cleanAddress, cleanTitle } from './clean-address';
import type { AnalyticsEvent } from './events';

/*
 * Everything said to Google goes through here (spec #549). Commands wait in `window.dataLayer`, which Google's script reads
 * from the start whenever it arrives. Every event names its address, referrer and title: Google's script reads the real ones
 * from the page for whatever is left out, and those can hold an Order Code, an eye power or typed words.
 */

declare global {
  interface Window {
    dataLayer?: IArguments[];
  }
}

/** Whether visits may be measured before the shopper has said so. Denied until the owner decides (#549, question 3). */
export const ANALYTICS_CONSENT: 'granted' | 'denied' = 'denied';

/** The page last told to Google: `shown` is its real path and query, never sent; the other two are what is sent. */
let page: { shown: string; address: string; referrer: string } | undefined;
/** The real path and query of the last page view. */
let viewed: string | undefined;

const shownAddress = () => window.location.pathname + window.location.search;

function gtag(..._command: unknown[]): void {
  // Google's script takes a command only as the `arguments` object, not as an array.
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
}

function firstReferrer(): string {
  const { referrer } = document;
  return referrer.startsWith(`${window.location.origin}/`) ? cleanAddress(referrer) : referrer;
}

function send(name: string, params: object): void {
  const id = process.env.NEXT_PUBLIC_GA_ID;
  if (!id || typeof window === 'undefined') return;

  // Read from the browser and not from the page view: a page's own event is sent before the page view of the move that opened it.
  const last = page;
  const now = last?.shown === shownAddress()
    ? last
    : { shown: shownAddress(), address: cleanAddress(window.location.href), referrer: last ? last.address : firstReferrer() };
  page = now;
  const context = { page_location: now.address, page_referrer: now.referrer, page_title: cleanTitle(now.address, document.title) };

  if (!last) {
    gtag('js', new Date());
    gtag('consent', 'default', { analytics_storage: ANALYTICS_CONSENT, ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  }
  if (now !== last) gtag('set', context); // for what Google's script sends by itself
  if (!last) gtag('config', id, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
  gtag('event', name, { ...params, ...context });
}

export function track(event: AnalyticsEvent): void {
  send(event.name, event.params);
}

/** Sends the page view of the address in the browser, once until the address changes. */
export function trackPageView(): void {
  if (viewed === shownAddress()) return;
  viewed = shownAddress();
  send('page_view', {});
}
