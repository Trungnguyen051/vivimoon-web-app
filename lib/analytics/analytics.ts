import { cleanAddress, cleanTitle } from './clean-address';
import type { AnalyticsEvent } from './events';

/*
 * Everything said to Google goes through here (spec #549). Commands wait in `window.dataLayer`, which Google's script reads
 * from the start whenever it arrives. Every event names its address, referrer and title: Google's script reads the real ones
 * from the page for whatever is left out, and those can hold an Order Code, a Default Rx or typed words.
 */

declare global {
  interface Window {
    dataLayer?: IArguments[];
  }
}

/** Whether visits may be measured before the shopper has said so. Denied until the owner decides (#549, question 3). */
export const ANALYTICS_CONSENT: 'granted' | 'denied' = 'denied';

/** A page as Google is told of it. `real` is its real path and query, kept to notice a move and never sent. */
type Page = { real: string; address: string; referrer: string };

let page: Page | undefined;
/** The real path and query of the last page view. */
let viewed: string | undefined;
/** Sends the page view that waits for its title. */
let sendWaiting: (() => void) | undefined;

const realAddress = () => window.location.pathname + window.location.search;

function gtag(..._command: unknown[]): void {
  // Google's script takes a command only as the `arguments` object, not as an array.
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
}

function firstReferrer(): string {
  const { referrer } = document;
  return referrer.startsWith(`${window.location.origin}/`) ? cleanAddress(referrer) : referrer;
}

const titleOf = ({ real, address }: Page) => (real === realAddress() ? cleanTitle(address, document.title) : undefined);

/** All three are always given, the shop's name while the title is not known yet: Google's script reads the tab for a value left out. */
const contextOf = (of: Page) => ({ page_location: of.address, page_referrer: of.referrer, page_title: titleOf(of) ?? 'Vivimoon' });

/**
 * Tells Google of the page in the browser when it is a new one, behind the start-up when it is the first, and returns it. Read
 * from the browser and not from the page view: a page's own event is sent before the page view of the move that opened it.
 * shortcut: a click on the old page while Back still waits for the server names the page to come, revisit if reports show it.
 */
function enterPage(id: string): Page {
  const last = page;
  const real = realAddress();
  if (last?.real === real) return last;
  sendWaiting?.();
  const entered: Page = { real, address: cleanAddress(window.location.href), referrer: last ? last.address : firstReferrer() };
  if (!last) {
    // Google's order: a consent default queued too late does not hold.
    gtag('consent', 'default', { analytics_storage: ANALYTICS_CONSENT, ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    gtag('js', new Date());
  }
  gtag('set', contextOf(entered)); // also for what Google's script sends by itself
  if (!last) gtag('config', id, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
  page = entered; // last, so a start-up that failed half way is made again
  return entered;
}

/** Whatever fails inside stays here: a page sends in the middle of buying, and counting must never stop that. */
function guarded<Args extends unknown[]>(send: (...args: Args) => void) {
  return (...args: Args): void => {
    try {
      send(...args);
    } catch (error) {
      console.error('Analytics failed', error);
    }
  };
}

export const track = guarded((event: AnalyticsEvent) => {
  const id = process.env.NEXT_PUBLIC_GA_ID;
  if (!id || typeof window === 'undefined') return;
  const here = enterPage(id);
  gtag('event', event.name, { ...event.params, ...contextOf(here) });
});

/**
 * Sends the page view of the address in the browser, once until the address changes. After a move it waits for the page's title,
 * at most 2 seconds and never past the next move or the closing of the page: reports list pages by title.
 */
export const trackPageView = guarded(() => {
  const id = process.env.NEXT_PUBLIC_GA_ID;
  if (!id || viewed === realAddress()) return;
  viewed = realAddress();
  const here = enterPage(id);
  if (titleOf(here)) return gtag('event', 'page_view', contextOf(here));

  const send = guarded(() => {
    sendWaiting = undefined;
    observer.disconnect();
    clearTimeout(timer);
    window.removeEventListener('pagehide', send);
    gtag('set', contextOf(here));
    gtag('event', 'page_view', contextOf(here));
  });
  const observer = new MutationObserver(() => { if (titleOf(here)) send(); });
  observer.observe(document.head, { childList: true, subtree: true, characterData: true });
  const timer = setTimeout(send, 2_000);
  window.addEventListener('pagehide', send);
  sendWaiting = send;
});
