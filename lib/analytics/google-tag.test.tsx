import { StrictMode, useEffect } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { queued } from '@/tests/analytics-queue';
import { answerConsent } from './consent';
import { GoogleTag } from './google-tag';
import { useAnalytics } from './use-analytics';

const nav = vi.hoisted(() => ({ address: new URL('http://localhost:3000') }));
vi.mock('next/navigation', () => ({
  usePathname: () => nav.address.pathname,
  useSearchParams: () => nav.address.searchParams,
}));

/** A page that sends an event as it opens, as the product page does. */
function Page({ children }: { children: string }) {
  const { track } = useAnalytics();
  useEffect(() => track({ name: 'view_item', params: { items: [] } }), [track, children]);
  return children;
}

const site = (path: string) => {
  window.history.pushState(null, '', path);
  document.title = 'Vivimoon';
  nav.address = new URL(window.location.href);
  return <StrictMode><Page>{path}</Page><GoogleTag /></StrictMode>;
};

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_GA_ID', 'G-TEST');
  answerConsent('granted');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  delete window.dataLayer;
});

it('sends one page view on the first load and one on every move, path or query, behind the page’s own event', () => {
  const pageViews = () => queued().filter(([, name]) => name === 'page_view').map((command) => (command[2] as { page_location: string }).page_location.slice(window.location.origin.length));
  const { rerender } = render(site('/vi/home'));
  expect(queued().slice(0, 5).map((command) => command[command[0] === 'event' ? 1 : 0])).toEqual(['consent', 'js', 'set', 'config', 'view_item']);
  expect(pageViews()).toEqual(['/vi/home']);
  rerender(site('/vi/collection/all-lenses'));
  rerender(site('/vi/collection/all-lenses?color=brown'));
  rerender(site('/vi/collection/all-lenses?color=brown')); // drawn again, not a move
  expect(pageViews()).toEqual(['/vi/home', '/vi/collection/all-lenses', '/vi/collection/all-lenses?color=brown']);
  // jsdom draws the tag and never loads it.
  expect(document.querySelectorAll('script[src="https://www.googletagmanager.com/gtag/js?id=G-TEST"]')).toHaveLength(1);
});

// The server cannot see the answer, so the first drawing says no while the page's own event already reads the yes (#552).
it('stays on a page loaded in full by a shopper who agreed before, and counts it once', () => {
  const page = site('/vi/product/aqua');
  const { href, origin, pathname, search } = window.location;
  const reload = vi.fn();
  vi.stubGlobal('location', { href, origin, pathname, search, reload }); // jsdom's own cannot be watched
  const container = document.body.appendChild(document.createElement('div'));
  container.innerHTML = renderToString(page);
  render(page, { container, hydrate: true });
  expect(reload).not.toHaveBeenCalled();
  expect(window).not.toHaveProperty('ga-disable-G-TEST');
  expect(queued().filter(([, name]) => name === 'page_view')).toHaveLength(1);
});
