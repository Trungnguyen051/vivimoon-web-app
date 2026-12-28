// What the scripts that walk the built site share (`npm run build` first): every page's addresses, and a server to ask them from.
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';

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

export const LOCALES = ['vi', 'en'];
export const MEMBER = { identifier: '0912345678', password: 'vivimoon123' };

/** Every page route with its addresses, without the language: none for a dynamic route that has no sample. */
export const pages = readdirSync(PAGES, { recursive: true })
  .filter((file) => path.basename(file) === 'page.tsx')
  .map((file) => `/${path.dirname(file).split(path.sep).filter((part) => part !== '.' && !part.startsWith('(')).join('/')}`)
  .map((route) => {
    const address = SAMPLES[route] ?? (route.includes('[') ? undefined : route);
    return { route, addresses: address ? [address, ...(QUERIES[route] ? [address + QUERIES[route]] : [])] : [] };
  });

/** Every page names itself in the tab, before the shop's name; Home alone keeps the site's own title. */
export const titleFault = (title, isHome) => title.endsWith(' | Vivimoon') === isHome && `the title is "${title}"`;

/** Starts the built app and waits until it answers. `log()` is all it has printed; the caller stops `server`. */
export async function startSite(port) {
  const env = { AUTH_COOKIE_SECRET: 'smoke-check-only-not-a-real-secret-0000', ...process.env };
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', port], { env });
  let log = '';
  server.stdout.on('data', (chunk) => (log += chunk));
  server.stderr.on('data', (chunk) => (log += chunk));
  for (let tries = 0; !log.includes('Ready'); tries++) {
    if (tries > 300 || server.exitCode !== null) {
      server.kill();
      throw new Error(`the server did not start:\n${log}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return { base: `http://localhost:${port}`, server, log: () => log };
}

/** A seeded member's cookies; all of them have the same password. */
export async function signIn(base, identifier = MEMBER.identifier) {
  const answer = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...MEMBER, identifier }) });
  if (!answer.ok) throw new Error(`sign-in answered ${answer.status}`);
  return answer.headers.getSetCookie().map((line) => {
    const [name, value] = line.split(';')[0].split(/=(.*)/);
    return { name, value, url: base };
  });
}
