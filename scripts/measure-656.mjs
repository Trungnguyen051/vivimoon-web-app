// Measures #656: a link is tapped, and before its page has come the shopper reloads, or leaves for another site. Where do they end?
// It counts and passes no verdict, after two controls: a tap left alone must end at its page, no tap must not. No CI job runs it: it is run by hand after a Next upgrade (docs/agents/checks.md), from a built worktree whose site runs (`npx next start -p 3656`).
// node scripts/measure-656.mjs <port of that site> <free port for the slow way to it> [runs] [trace] [part of a case's name, such as 'all reload']
// A proxy makes the network slow per visit (cookie `slow`): page reads take READ ms, whole pages DOC ms; `all` also the reads ahead.
import http from 'node:http';
import { pathToFileURL } from 'node:url';
const playwright = await import(pathToFileURL(process.cwd() + '/').href + 'node_modules/playwright/index.mjs');
const [up, port, RUNS, TRACE, ONLY] = [Number(process.argv[2]), Number(process.argv[3]), Number(process.argv[4] ?? 12), process.argv[5] === 'trace', process.argv[6]];
const base = `http://localhost:${port}`, other = `http://127.0.0.1:${port}/elsewhere`, READ = 1400, DOC = 500;
const proxy = http.createServer((req, res) => {
  const later = (ms, act) => setTimeout(act, ms);
  if (req.url.startsWith('/elsewhere')) return later(DOC, () => { res.setHeader('content-type', 'text/html'); res.end('<title>elsewhere</title><h1>elsewhere</h1>'); });
  const slow = /slow=(\w+)/.exec(req.headers.cookie ?? '')?.[1], isRead = !!req.headers.rsc, isAhead = !!req.headers['next-router-prefetch'] || !!req.headers['next-router-segment-prefetch'];
  const isDoc = req.headers['sec-fetch-dest'] === 'document' || (!isRead && /text\/html/.test(req.headers.accept ?? ''));
  const ms = !slow ? 0 : isRead ? (isAhead && slow !== 'all' ? 0 : READ) : isDoc ? DOC : 0;
  later(ms, () => {
    const ask = http.request({ port: up, path: req.url, method: req.method, headers: req.headers }, (got) => { res.writeHead(got.statusCode, got.headers); got.pipe(res); });
    ask.on('error', () => res.destroy()); req.pipe(ask);
  });
});
await new Promise((r) => proxy.listen(port, r));
const FROM = '/vi/collection/all-lenses', TO = '/vi/product/savage-gray';
const WAYS = {
  reload: (page) => page.reload({ waitUntil: 'commit' }),
  'outside link': (page) => page.locator('#elsewhere').evaluate((a) => a.scrollIntoView()).then(() => page.touchscreen.tap(60, 780)),
  // The shopper came from that site: Back from our first page leads there.
  'back to the other site': (page) => page.evaluate(() => history.back()),
  'address typed': (page) => page.goto(other, { waitUntil: 'commit' }),
};
const CONTROLS = { 'tap left alone': TO, 'no tap': FROM };
async function run(browser, slow, way) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, locale: 'vi-VN' });
  const page = await context.newPage(); page.setDefaultTimeout(15000);
  const log = []; let t0 = Date.now(); const note = (...x) => log.push([Date.now() - t0, ...x]);
  try {
    if (slow === 'all') await page.route((u) => u.searchParams.has('_rsc'), (r) => r.abort()); // nothing read ahead on a slow network
    if (way.startsWith('back')) await page.goto(other);
    await page.goto(base + FROM);
    await page.waitForFunction(() => performance.getEntriesByType('resource').some(({ name, responseEnd }) => name.endsWith('/api/auth/session') && responseEnd > 0));
    const lens = page.locator(`main a[href="${TO}"]`).first();
    await lens.evaluate((a, href) => {
      a.scrollIntoView({ block: 'center', behavior: 'instant' });
      // The site has no outside link that opens in the same tab: the check adds one, over everything.
      const out = Object.assign(document.createElement('a'), { id: 'elsewhere', href, textContent: 'elsewhere' }); out.style.cssText = 'position:fixed;left:0;bottom:0;width:120px;height:60px;z-index:99999;background:#fff'; document.documentElement.append(out);
    }, other);
    await page.waitForTimeout(400);
    if (slow === 'all') await page.unrouteAll();
    await context.addCookies([{ name: 'slow', value: slow, url: base }]);
    const isTold = (r) => r.isNavigationRequest() || (r.headers().rsc && !r.headers()['next-router-prefetch']);
    const name = (r) => `${r.isNavigationRequest() ? 'DOCUMENT' : 'read'} ${r.url().replace(/\?.*/, '').split('/').slice(3).join('/')}`;
    page.on('request', (r) => isTold(r) && note('asked', name(r)));
    page.on('requestfailed', (r) => isTold(r) && note('broken off', name(r), r.failure()?.errorText));
    page.on('response', (r) => isTold(r.request()) && note('answered', name(r.request())));
    page.on('framenavigated', (f) => f === page.mainFrame() && note('address', f.url().split('/').slice(3).join('/')));
    const box = await lens.boundingBox(); t0 = Date.now(); note('tap the lens');
    if (way !== 'no tap') await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(400);
    const stood = new URL(page.url()).pathname; note(way, 'while at', stood);
    WAYS[way]?.(page).catch((e) => note('way said', e.message.split('\n')[0]));
    await page.waitForTimeout(READ + 1000);
    const end = new URL(page.url()).pathname, h1 = await page.locator('h1').first().innerText().catch(() => '');
    note('ends at', end, h1);
    return { stood, end, documents: log.filter(([, w, n]) => w === 'asked' && n.startsWith('DOCUMENT')).length, log };
  } catch (e) { return { stopped: e.message.split('\n')[0], log }; } finally { await context.close(); }
}
const start = Date.now();
await Promise.all(['webkit', 'chromium'].map(async (engine) => {
  const browser = await playwright[engine].launch();
  for (const [way, must] of Object.entries(CONTROLS)) {
    const { end, stopped } = await run(browser, 'read', way);
    console.log(`== ${engine} | control: ${way} | ends ${end ?? stopped}, must be ${must}`);
    if (end !== must) { console.log('The counts of this browser would prove nothing: stopped.'); process.exitCode = 1; return browser.close(); }
  }
  for (const slow of ['read', 'all']) for (const way of Object.keys(WAYS)) {
    if (ONLY && !`${slow} ${way}`.includes(ONLY)) continue;
    const all = []; while (all.length < RUNS) all.push(...await Promise.all(Array.from({ length: Math.min(6, RUNS - all.length) }, () => run(browser, slow, way))));
    const ends = {}; for (const r of all) { const k = r.stopped ? `stopped: ${r.stopped}` : `stood ${r.stood} -> ends ${r.end} (documents ${r.documents})`; ends[k] = (ends[k] ?? 0) + 1; }
    console.log(`== ${engine} | slow: ${slow} | ${way} | ${JSON.stringify(ends)}`);
    if (TRACE) for (const l of all[0].log) console.log('   ', ...l);
  }
  await browser.close();
}));
proxy.close(); proxy.closeAllConnections(); console.log(`${Math.round((Date.now() - start) / 1000)} s`);
