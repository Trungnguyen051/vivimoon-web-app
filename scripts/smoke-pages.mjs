// Requests every page of a built app (`npm run build` first) from a real server, signed out and as a seeded member.
// Stories and unit tests render on the client only, so they cannot see what a Server Component does on a server: a
// function prop passed to a client component answered 500 on /orders/track with every test green (#425).
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';

const PORT = process.env.PORT ?? '3931';
const BASE = `http://localhost:${PORT}`;
const PAGES = path.join('app', '[locale]');

/** What fills a dynamic route, from the mock seeds, and the words Search needs to answer. A new dynamic route needs a line here. */
const SAMPLES = {
  '/[...rest]': '/no-such-page',
  '/account/orders/[id]': '/account/orders/order-seed-1',
  '/articles/[slug]': '/articles/mau-lens-hop-tong-da-vang',
  '/checkout/qr/[code]': '/checkout/qr/VVM-SEED0001',
  '/collection/[slug]': '/collection/all-lenses',
  '/product/[slug]': '/product/aqua-daily-clear',
  '/search': '/search?q=gray',
  '/support/guides/[slug]': '/support/guides/cach-deo-va-thao-lens',
  '/support/policies/[name]': '/support/policies/returns-warranty',
};
/** Pages that draw something else with a query: requested with it as well as without. */
// The success page needs a paid order: an unpaid QR one is forwarded to its QR page.
const QUERIES = { '/orders/track': '?code=VVM-SEED0001', '/checkout/success': '?code=VVM-SEED0003' };
/** Routes that are not meant to answer 200. Every other one must, to one of the two visitors: a stale sample is not a pass. */
const EXPECTED = { '/[...rest]': 404, '/account': 307, '/forgot-password': 307, '/sign-in': 307, '/sign-up': 307, '/support/faq': 308 };
/** Pages search engines may not list, and everything under them (spec #526); in English no page is listed. A 404 always carries the mark. */
const UNLISTED = ['/account', '/cart', '/checkout', '/orders/track', '/search', '/[...rest]'];
const LOCALES = ['vi', 'en'];
const MEMBER = { identifier: '0912345678', password: 'vivimoon123' };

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
    title.endsWith(' | Vivimoon') === (route === '/home') && `the title is "${title}"`,
    isNoindex !== isUnlisted && (isUnlisted ? 'no noindex mark' : 'a noindex mark on a listed page'),
  ].filter(Boolean);
}

const routes = readdirSync(PAGES, { recursive: true })
  .filter((file) => path.basename(file) === 'page.tsx')
  .map((file) => `/${path.dirname(file).split(path.sep).filter((part) => part !== '.' && !part.startsWith('(')).join('/')}`);

const env = { AUTH_COOKIE_SECRET: 'smoke-check-only-not-a-real-secret-0000', ...process.env };
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', PORT], { env });
let log = '';
server.stdout.on('data', (chunk) => (log += chunk));
server.stderr.on('data', (chunk) => (log += chunk));

const failures = [];
try {
  for (let tries = 0; !log.includes('Ready'); tries++) {
    if (tries > 300 || server.exitCode !== null) throw new Error(`the server did not start:\n${log}`);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  const login = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(MEMBER),
  });
  if (!login.ok) throw new Error(`sign-in answered ${login.status}:\n${log}`);
  const cookie = login.headers.getSetCookie().map((line) => line.split(';')[0]).join('; ');

  for (const route of routes) {
    const url = SAMPLES[route] ?? (route.includes('[') ? undefined : route);
    if (!url) {
      failures.push(`${route}: no sample address, add one to SAMPLES`);
      continue;
    }
    for (const address of (QUERIES[route] ? [url, url + QUERIES[route]] : [url]).flatMap((path) => LOCALES.map((locale) => `/${locale}${path}`))) {
      const answered = [];
      for (const headers of [{}, { cookie }]) {
        const before = log.length;
        const response = await fetch(BASE + address, { headers, redirect: 'manual' });
        // Read to the end: an error inside a streamed part is logged after the status line.
        const html = await response.text();
        answered.push(response.status);
        const logged = log.slice(before);
        if (response.status >= 500 || /⨯|Error:|digest:/.test(logged)) {
          failures.push(`${address} (${headers.cookie ? 'member' : 'signed out'}): ${response.status}\n${logged.slice(0, 600)}`);
        }
        if (response.status === 200 || response.status === 404) {
          for (const fault of headFaults(route, address.slice(1, 3), html)) failures.push(`${address}: ${fault}`);
        }
      }
      const expected = EXPECTED[route] ?? 200;
      if (!answered.includes(expected)) failures.push(`${address}: expected ${expected}, answered ${answered.join(' and ')}`);
    }
  }

  // A missing file matches no page: at the top `next.config.ts` answers it with our own 404, under a folder `[...rest]` does.
  for (const address of ['/x.png', '/images/missing.jpg']) {
    const missing = await fetch(BASE + address, { redirect: 'manual' });
    const faults = headFaults('/[...rest]', 'vi', await missing.text());
    if (missing.status !== 404 || faults.length) failures.push(`${address}: answered ${missing.status} ${faults.join(', ')}`);
  }

  // The files a crawler, a tab and a shared link ask for: answered as themselves, never sent under a language.
  const FILES = { '/robots.txt': 'text/plain', '/sitemap.xml': 'application/xml', '/favicon.ico': 'image/', '/apple-icon.png': 'image/png', '/share.png': 'image/png' };
  for (const [address, type] of Object.entries(FILES)) {
    const file = await fetch(BASE + address, { redirect: 'manual' });
    const answered = file.headers.get('content-type') ?? '';
    if (file.status !== 200 || !answered.startsWith(type)) failures.push(`${address}: answered ${file.status} ${answered}`);
  }
} finally {
  server.kill();
}

console.log(failures.length ? failures.join('\n\n') : `${routes.length} pages rendered on the server`);
process.exitCode = failures.length ? 1 : 0;
