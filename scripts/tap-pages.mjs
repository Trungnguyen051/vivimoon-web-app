// Taps a link of a built app (`npm run build` first) as a shopper does and looks at every frame until the page is there
// (spec #585): never an empty page, the outline before the content and of its size, and Back at the same place from its first frame with no outline.
// It asserts order and shape, never a time. `node scripts/tap-pages.mjs [address]` taps a site that already runs, a preview say.
import * as playwright from 'playwright';
import { startSite } from './site-pages.mjs';

/** Each move: the page tapped on, the page the link leads to, and the parts that stand in the same place in its outline and in the page. */
const MOVES = [
  { name: 'Products Home to Listing', from: '/vi/products', to: '/vi/collection/all-lenses', parts: 'main, main [data-filters] [class*="lg:grid-cols-3"] > *' },
];
const SIZES = [{ width: 375, height: 812 }, { width: 1440, height: 900 }];
/** How long what is on screen stands before the next answer is let through, so that a frame shows it. */
const STANDS = 500;
/** The page's answer waits for the outline this long; then it goes through and the missing outline is the fault. */
const GIVE_UP = 8000;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** In the page: does `act`, then notes each frame's state until `path` shows its heading and for a second after. */
function watch({ act, path, parts }) {
  return new Promise((done) => {
    const states = [], shifts = [], places = {}, scrolls = [];
    // The address changes before the page does: until its heading is gone, the old page is still there.
    const oldHeading = document.querySelector('main h1');
    new PerformanceObserver((list) => shifts.push(...list.getEntries())).observe({ type: 'layout-shift' });
    const place = () => [...document.querySelectorAll(parts)].filter((part) => part.checkVisibility()).map((part) => {
      const box = part.getBoundingClientRect();
      return [box.left, box.top + scrollY, box.width, box.height].map(Math.round);
    });
    const start = performance.now();
    let outlineAt, contentAt;
    const look = () => {
      const now = performance.now(), main = document.querySelector('main');
      const isOutline = !!main?.querySelector('[data-slot="skeleton"]');
      // Every page and every outline is taller than this.
      const state = !(main?.getBoundingClientRect().height >= 400) ? 'empty' : isOutline ? 'outline' : location.pathname === path && !oldHeading.isConnected && main.querySelector('h1') ? 'content' : 'old page';
      if (states.at(-1) !== state) states.push(state);
      if (state === 'outline') { outlineAt ??= now; places.outline ??= place(); }
      if (state === 'content') { contentAt ??= now; places.content = place(); if (scrolls.at(-1) !== Math.round(scrollY)) scrolls.push(Math.round(scrollY)); }
      if (now - (contentAt ?? start + 14000) < 1000) return requestAnimationFrame(look);
      // WebKit reports no shifts: there the places alone speak.
      const shift = shifts.filter((entry) => entry.startTime > outlineAt).reduce((sum, entry) => sum + entry.value, 0);
      done({ states, places, shift, scrolls });
    };
    if (act === 'back') history.back();
    else document.querySelector('[data-tap]').click();
    look();
  });
}

/** One tap and the way back. `isAhead`: the tap comes while the browser is still reading the link ahead. */
async function faultsOf(browser, base, viewport, move, isAhead) {
  const context = await browser.newContext({ viewport, isMobile: viewport.width < 1024, hasTouch: viewport.width < 1024, locale: 'vi-VN' });
  const faults = [];
  const must = (isTrue, what) => isTrue || faults.push(what);
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    page.on('pageerror', (error) => faults.push(`page error: ${error.message.split('\n')[0]}`));
    let tapped;
    const isTapped = new Promise((resolve) => (tapped = resolve));
    let held;
    const isHeld = new Promise((resolve) => (held = resolve));
    // The tapped link's own reads: a tile that leads to the same page with a filter has a query, and is left alone.
    const isLinksOwn = (url) => url.pathname === move.to && url.searchParams.size === 1 && url.searchParams.has('_rsc');
    // Not `networkidle`: on a busy machine that comes before the page has begun to read the link.
    const isRead = page.waitForEvent('requestfinished', (request) => {
      const headers = request.headers();
      return isLinksOwn(new URL(request.url())) && !!headers['next-router-prefetch'] && !headers['next-router-segment-prefetch'];
    }).then(() => true, () => false);
    await page.route(isLinksOwn, async (route) => {
      const headers = route.request().headers();
      // A link is read ahead in two steps. Before the first, the route's tree, the browser knows of no loading screen, and a tap
      // keeps the old page; it is the second, the loading screen itself, that drew an empty page in Next 16.3.1.
      if (headers['next-router-segment-prefetch']) return route.continue().catch(() => {});
      if (!headers['next-router-prefetch']) {
        await page.locator('main [data-slot="skeleton"]:visible').first().waitFor({ timeout: GIVE_UP }).catch(() => {});
        await wait(STANDS);
      } else if (isAhead) {
        held();
        await isTapped;
        await wait(STANDS);
      }
      await route.continue().catch(() => {});
    });
    await page.goto(base + move.from);
    const link = page.locator(`main a[href="${move.to}"]:visible`).first();
    await link.evaluate((element) => { element.scrollIntoView({ block: 'center', behavior: 'instant' }); element.dataset.tap = ''; });
    if (!await Promise.race([isAhead ? isHeld.then(() => true) : isRead, wait(10000)])) throw new Error('the link was not read ahead');
    if (!isAhead) await wait(STANDS);
    const left = await page.evaluate(() => Math.round(scrollY));

    const watching = page.evaluate(watch, { act: 'tap', path: move.to, parts: move.parts });
    tapped();
    const there = await watching;
    const order = there.states.filter((state) => state !== 'old page').join(', ');
    must(order === 'outline, content', `after the tap: ${order || 'nothing new'}; not the outline, then the content`);
    must(there.shift === 0, `the layout shifts by ${there.shift} from outline to content`);
    const [outline = [], content = []] = [there.places.outline, there.places.content];
    must(outline.length > 1 && outline.length === content.length, `${outline.length} parts in the outline, ${content.length} in the page`);
    outline.forEach((box, i) => must(box.every((side, k) => Math.abs(side - content[i]?.[k]) <= 1), `part ${i} (left, top, width, height) is ${box} in the outline, ${content[i]} in the page`));

    const back = await page.evaluate(watch, { act: 'back', path: move.from, parts: move.parts });
    must(back.states.filter((state) => state !== 'old page').join() === 'content', `Back shows ${back.states.join(', ')}; not the page alone`);
    must(back.scrolls.every((place) => Math.abs(place - left) <= 1), `Back stands at ${back.scrolls.slice(0, 5).join(', ')}${back.scrolls.length > 5 ? ` ... ${back.scrolls.at(-1)}` : ''}; not at ${left} from its first frame`);
    must(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior) === 'smooth', 'after Back the page no longer scrolls smoothly');
  } catch (error) {
    faults.push(`not checked to the end: ${error.message.split('\n')[0]}`);
  }
  await context.close();
  return faults;
}

const site = process.argv[2] ? { base: process.argv[2] } : await startSite(process.env.PORT ?? '3932');
const failures = [];
let taps = 0;
try {
  await Promise.all(['chromium', 'webkit'].map(async (name) => {
    const browser = await playwright[name].launch();
    for (const move of MOVES) for (const viewport of SIZES) {
      await Promise.all([false, true].map(async (isAhead) => {
        taps++;
        const faults = await faultsOf(browser, site.base, viewport, move, isAhead);
        failures.push(...faults.map((fault) => `${move.name}, ${name}, ${viewport.width}, ${isAhead ? 'tapped during the read-ahead' : 'tapped once read ahead'}: ${fault}`));
      }));
    }
    await browser.close();
  }));
} finally {
  site.server?.kill();
}
console.log(failures.length ? failures.join('\n') : `${taps} taps: the outline, then the page, and Back to the same place`);
process.exitCode = failures.length ? 1 : 0;
