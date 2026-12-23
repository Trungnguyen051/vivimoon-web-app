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
const QUERIES = { '/orders/track': '?code=VVM-SEED0001', '/checkout/success': '?code=VVM-SEED0001' };
/** Routes that are not meant to answer 200. Every other one must, to one of the two visitors: a stale sample is not a pass. */
const EXPECTED = { '/[...rest]': 404, '/account': 307, '/forgot-password': 307, '/sign-in': 307, '/sign-up': 307, '/support/faq': 308 };
const MEMBER = { identifier: '0912345678', password: 'vivimoon123' };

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
    for (const address of QUERIES[route] ? [url, url + QUERIES[route]] : [url]) {
      const answered = [];
      for (const headers of [{}, { cookie }]) {
        const before = log.length;
        // shortcut: Vietnamese only; add `en` if a page ever differs by locale in what its server renders.
        const response = await fetch(`${BASE}/vi${address === '/' ? '' : address}`, { headers, redirect: 'manual' });
        // Read to the end: an error inside a streamed part is logged after the status line.
        await response.text();
        answered.push(response.status);
        const logged = log.slice(before);
        if (response.status >= 500 || /⨯|Error:|digest:/.test(logged)) {
          failures.push(`${address} (${headers.cookie ? 'member' : 'signed out'}): ${response.status}\n${logged.slice(0, 600)}`);
        }
      }
      const expected = EXPECTED[route] ?? 200;
      if (!answered.includes(expected)) failures.push(`${address}: expected ${expected}, answered ${answered.join(' and ')}`);
    }
  }
} finally {
  server.kill();
}

console.log(failures.length ? failures.join('\n\n') : `${routes.length} pages rendered on the server`);
process.exitCode = failures.length ? 1 : 0;
