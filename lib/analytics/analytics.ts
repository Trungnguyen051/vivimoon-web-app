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

/** A page as Google is told of it. `shown` is its real path and query, kept to notice a move and never sent. */
type Page = { shown: string; address: string; referrer: string };

let page: Page | undefined;
/** The real path and query of the last page view. */
let viewed: string | undefined;
/** Sends the page view that waits for its title. */
let sendWaiting: (() => void) | undefined;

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

const titleOf = ({ shown, address }: Page) => (shown === shownAddress() ? cleanTitle(address, document.title) : undefined);

/** All three are always named, a title not known yet too: Google's script reads the tab itself for a value it is not given. */
const contextOf = (of: Page) => ({ page_location: of.address, page_referrer: of.referrer, page_title: titleOf(of) ?? 'Vivimoon' });

/**
 * The page in the browser, told to Google first when it is a new one, behind the start-up when it is the first. Read from the
 * browser and not from the page view: a page's own event is sent before the page view of the move that opened it.
 */
function currentPage(id: string): Page {
  const last = page;
  const shown = shownAddress();
  if (last?.shown === shown) return last;
  sendWaiting?.();
  page = { shown, address: cleanAddress(window.location.href), referrer: last ? last.address : firstReferrer() };
  if (!last) {
    gtag('js', new Date());
    gtag('consent', 'default', { analytics_storage: ANALYTICS_CONSENT, ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  }
  gtag('set', contextOf(page)); // also for what Google's script sends by itself
  if (!last) gtag('config', id, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
  return page;
}

export function track(event: AnalyticsEvent): void {
  const id = process.env.NEXT_PUBLIC_GA_ID;
  if (!id || typeof window === 'undefined') return;
  const now = currentPage(id);
  gtag('event', event.name, { ...event.params, ...contextOf(now) });
}

/**
 * Sends the page view of the address in the browser, once until the address changes. After a move it waits for the page's title,
 * at most 2 seconds and never past the next move or the closing of the page: reports list pages by title.
 */
export function trackPageView(): void {
  const id = process.env.NEXT_PUBLIC_GA_ID;
  if (!id || viewed === shownAddress()) return;
  viewed = shownAddress();
  const now = currentPage(id);
  if (titleOf(now)) return gtag('event', 'page_view', contextOf(now));

  const send = () => {
    sendWaiting = undefined;
    observer.disconnect();
    clearTimeout(timer);
    window.removeEventListener('pagehide', send);
    gtag('set', contextOf(now));
    gtag('event', 'page_view', contextOf(now));
  };
  const observer = new MutationObserver(() => { if (titleOf(now)) send(); });
  observer.observe(document.head, { childList: true, subtree: true, characterData: true });
  const timer = setTimeout(send, 2_000);
  window.addEventListener('pagehide', send);
  sendWaiting = send;
}
