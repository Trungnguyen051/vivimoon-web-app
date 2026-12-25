// Requests every page of a built app (`npm run build` first) from a real server, signed out and as a seeded member.
// Stories and unit tests render on the client only, so they cannot see what a Server Component does on a server: a
// function prop passed to a client component answered 500 on /orders/track with every test green (#425).
import { LOCALES, MEMBER, pages, startSite, titleFault } from './site-pages.mjs';

/** Routes that are not meant to answer 200. Every other one must, to one of the two visitors: a stale sample is not a pass. */
const EXPECTED = { '/[...rest]': 404, '/account': 307, '/forgot-password': 307, '/sign-in': 307, '/sign-up': 307, '/support/faq': 308 };
/** Pages search engines may not list, and everything under them (spec #526); in English no page is listed. A 404 always carries the mark. */
const UNLISTED = ['/account', '/cart', '/checkout', '/orders/track', '/search', '/[...rest]'];
/**
 * Answered without an `h1`, which the browser draws: the cart is in the browser, so the server sends a skeleton, and a 404 is an
 * empty shell. Signed out, an account page is left out too: it draws only the sign-in pop-up.
 */
const BROWSER_DRAWN = ['/cart', '/checkout', '/checkout/success', '/no-such-page'];

/** What the page's HTML says to a browser tab, a screen reader and a crawler, against what it should. */
function headFaults(route, locale, html) {
  const isUnlisted = locale !== 'vi' || UNLISTED.some((path) => route === path || route.startsWith(`${path}/`));
  const lang = html.match(/<html[^>]*\slang="([^"]*)"/)?.[1];
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
  // Next marks a 404 itself, `noindex` alone.
  const isNoindex = html.includes(`<meta name="robots" content="${route === '/[...rest]' ? 'noindex' : 'noindex, nofollow'}"/>`);
  return [
    // Next sends a 404 as an empty shell that the browser fills in, `lang` with it.
    route !== '/[...rest]' && lang !== locale && `lang is ${lang}`,
    titleFault(title, route === '/home'),
    isNoindex !== isUnlisted && (isUnlisted ? 'no noindex mark' : 'a noindex mark on a listed page'),
  ].filter(Boolean);
}

/** An unknown thing at a known route. A loading screen answers 200 with its first byte, so each such route checks above it that the thing exists (spec #585). */
const UNKNOWN = ['/collection/no-such-list', '/collection/no-such-list?page=2', '/product/no-such-lens', '/articles/no-such-article', '/support/guides/no-such-guide', '/support/policies/no-such-policy'];
/** The same for the member: an order that is not there, and one of another member. Signed out, any order's address shows the sign-in pop-up. */
const UNKNOWN_TO_MEMBER = ['/account/orders/no-such-order', '/account/orders/order-seed-6'];

const failures = [];
const { base, server, log } = await startSite(process.env.PORT ?? '3931');
try {
  const login = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(MEMBER),
  });
  if (!login.ok) throw new Error(`sign-in answered ${login.status}:\n${log()}`);
  const cookie = login.headers.getSetCookie().map((line) => line.split(';')[0]).join('; ');

  for (const { route, addresses } of pages) {
    if (!addresses.length) failures.push(`${route}: no sample address, add one to SAMPLES in site-pages.mjs`);
    for (const address of addresses.flatMap((path) => LOCALES.map((locale) => `/${locale}${path}`))) {
      const answered = [];
      for (const headers of [{}, { cookie }]) {
        const before = log().length;
        const response = await fetch(base + address, { headers, redirect: 'manual' });
        // Read to the end: an error inside a streamed part is logged after the status line.
        const html = await response.text();
        answered.push(response.status);
        const logged = log().slice(before);
        if (response.status >= 500 || /⨯|Error:|digest:/.test(logged)) {
          failures.push(`${address} (${headers.cookie ? 'member' : 'signed out'}): ${response.status}\n${logged.slice(0, 600)}`);
        }
        if (response.status === 200 || response.status === 404) {
          for (const fault of headFaults(route, address.slice(1, 3), html)) failures.push(`${address}: ${fault}`);
          const headings = html.match(/<h1[\s>]/g)?.length ?? 0;
          const isLeftOut = BROWSER_DRAWN.includes(address.slice(3)) || (!headers.cookie && route.startsWith('/account'));
          if (headings > 1 || (headings === 0 && !isLeftOut)) failures.push(`${address} (${headers.cookie ? 'member' : 'signed out'}): ${headings} h1 headings, not one`);
        }
      }
      const expected = EXPECTED[route] ?? 200;
      if (!answered.includes(expected)) failures.push(`${address}: expected ${expected}, answered ${answered.join(' and ')}`);
    }
  }

  // A missing file matches no page: at the top `next.config.ts` answers it with our own 404, under a folder `[...rest]` does.
  const inEachLanguage = (paths) => paths.flatMap((path) => LOCALES.map((locale) => `/${locale}${path}`));
  const missingAddresses = [...['/x.png', '/images/missing.jpg', ...inEachLanguage(UNKNOWN)].map((address) => [address, {}]), ...inEachLanguage(UNKNOWN_TO_MEMBER).map((address) => [address, { cookie }])];
  for (const [address, headers] of missingAddresses) {
    const missing = await fetch(base + address, { headers, redirect: 'manual' });
    const faults = headFaults('/[...rest]', address.startsWith('/en/') ? 'en' : 'vi', await missing.text());
    if (missing.status !== 404 || faults.length) failures.push(`${address}: answered ${missing.status} ${faults.join(', ')}`);
  }

  // The files a crawler, a tab and a shared link ask for: answered as themselves, never sent under a language.
  const FILES = { '/robots.txt': 'text/plain', '/sitemap.xml': 'application/xml', '/favicon.ico': 'image/', '/apple-icon.png': 'image/png', '/share.png': 'image/png' };
  for (const [address, type] of Object.entries(FILES)) {
    const file = await fetch(base + address, { redirect: 'manual' });
    const answered = file.headers.get('content-type') ?? '';
    if (file.status !== 200 || !answered.startsWith(type)) failures.push(`${address}: answered ${file.status} ${answered}`);
  }
} finally {
  server.kill();
}

console.log(failures.length ? failures.join('\n\n') : `${pages.length} pages rendered on the server`);
process.exitCode = failures.length ? 1 : 0;
