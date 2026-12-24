// Taps a link of a built app (`npm run build` first) as a shopper does and looks at every frame until the page is there
// (spec #585): never an empty page, the outline before the content and of its size, the page at its top, the first view rising in part after part, and
// Back at the same place from its first frame with no outline. Nothing rises on a visit's first page, after Back or Forward, or under reduced motion.
// It asserts order and shape, never a time. `node scripts/tap-pages.mjs [address]` taps a site that already runs, a preview say.
import * as playwright from 'playwright';
import { startSite } from './site-pages.mjs';

const CRUMB = 'main nav[aria-label] a';
const HOME = 'header a[href="/vi/home"]';
const SEARCH_BUTTON = 'header button[aria-label="Tìm kiếm..."]';
const searchTitle = (words) => `Kết quả tìm kiếm cho “${words}” | Vivimoon`;
/**
 * Each move: the page tapped on, the page the link leads to, a link in it (`onward`, to come Back from), the parts that stand in the
 * same place in its outline and in the page, and the groups that rise there. `sides`: 3 leaves out a part's height, which is the
 * text's own. `least`: the least height of the page. `title`: the browser tab's, in the end. `opens`: the button to press first.
 * `isUnlinked`: no page of the sample data links there, so the check adds a link. `isPhoneOnly`: only a phone draws the link.
 * `isPhoneStill`: a phone's first view holds only what stands above the loading screen, so nothing rises there.
 * `isBrief`: only the two ways that differ from page to page.
 */
const MOVES = [
  { name: 'Products Home to Listing', from: '/vi/products', to: '/vi/collection/all-lenses', onward: 'main a[href^="/vi/product/"]', parts: 'main, main [data-filters] [class*="lg:grid-cols-3"] > *', rising: ['single parts', 'cards'] },
  {
    name: 'Products Home to Search', isBrief: true, from: '/vi/products', to: '/vi/search?q=Gray', opens: SEARCH_BUTTON, onward: 'main a[href^="/vi/product/"]', title: searchTitle('Gray'),
    parts: 'main [class*="lg:grid-cols-4"] > :first-child, main [class*="md:grid-cols-2"] > :first-child', rising: ['single parts', 'cards'],
  },
  {
    name: 'Article to Knowledge', isBrief: true, from: '/vi/articles/mau-lens-hop-tong-da-vang', to: '/vi/articles', onward: HOME,
    parts: 'main [class*="lg:w-70.5"]:first-child, main .grid-cols-3 > :first-child, main .divide-y > :first-child', sides: 3, isPhoneStill: true, rising: ['single parts'],
  },
  {
    name: 'Knowledge to Article', isBrief: true, from: '/vi/articles', to: '/vi/articles/lens-khoa-am-hay-lens-cho-mat-tho', onward: CRUMB,
    parts: 'main h1, main .max-w-200', sides: 3, rising: ['cards'],
  },
  {
    name: 'Knowledge to Makeup Looks', isBrief: true, isPhoneOnly: true, from: '/vi/articles', to: '/vi/articles/makeup-looks', onward: HOME,
    parts: 'main, main .pb-34', least: 150, rising: ['single parts'],
  },
  {
    name: 'Support to accessories', isBrief: true, isUnlinked: true, from: '/vi/support', to: '/vi/collection/accessories', onward: HOME, title: 'Phụ kiện | Vivimoon',
    parts: 'main, main .pb-34', least: 150, rising: ['single parts'],
  },
  {
    name: 'Support to Guide', isBrief: true, isUnlinked: true, from: '/vi/support', to: '/vi/support/guides/cach-deo-va-thao-lens', onward: CRUMB,
    parts: 'main h1, main [class*="200px_1fr"]:not([class*="200px_1fr"] ~ *) > :first-child', rising: ['single parts', 'cards'],
  },
  {
    name: 'Support to Policy', isBrief: true, from: '/vi/support', to: '/vi/support/policies/returns-warranty', onward: CRUMB,
    parts: 'main h1, main .max-w-200', sides: 3, rising: ['cards'],
  },
];
/** Searches differ in the query alone, which Next once lost: the tab then kept the last one's title (#563). */
const SEARCHES = ['zzzz', 'Gray', 'Trong suốt'];
const SIZES = [{ width: 375, height: 812 }, { width: 1440, height: 900 }];
/** How long what is on screen stands before the next answer is let through, so that a frame shows it. */
const STANDS = 500;
/** The page's answer waits for the outline this long; then it goes through and the missing outline is the fault. */
const GIVE_UP = 8000;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** In the page, before its own scripts: `window.noteRise()` notes each marked part (`Arrive`) drawn faint or below its place now and tells whether there is one; `window.rose()` sums them up. */
function noteRises() {
  /** Each part that rose, with the delay it waited. Not its place frame by frame: on a busy machine WebKit reports an old one as a rise ends. */
  const delays = new Map();
  const GROUPS = { 'single parts': '[data-arrive="true"]', cards: '[data-arrive="each"] > *' };
  window.noteRise = () => [...document.querySelectorAll(Object.values(GROUPS).join())].filter((part) => {
    const { translate, opacity, animationDelay } = getComputedStyle(part);
    const isRising = parseFloat(translate.split(' ')[1] ?? 0) > 0 || opacity !== '1';
    if (isRising && !delays.has(part)) delays.set(part, parseFloat(animationDelay));
    return isRising;
  }).length > 0;
  // Once all stands still, so that each box is the part's own place.
  window.rose = () => ({
    rose: delays.size, fades,
    groups: Object.entries(GROUPS).map(([name, selector]) => {
      const parts = [...document.querySelectorAll(selector)].map((part) => {
        const box = part.getBoundingClientRect();
        return { delay: delays.get(part), top: Math.round(box.top), left: box.left, isInView: box.width > 0 && box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth };
      }).sort((a, b) => a.top - b.top || a.left - b.left);
      return {
        name, inView: parts.filter(({ isInView }) => isInView).length,
        // Rose though the first view does not hold it, or did not though it does.
        wrong: parts.filter(({ isInView, delay }) => isInView !== (delay !== undefined)).length,
        delays: parts.flatMap(({ delay }) => delay ?? []),
      };
    }),
  });
  // The page fade (`PageTransition`), counted as it begins: a busy machine may draw no frame of it.
  let fades = 0;
  const start = document.startViewTransition;
  document.startViewTransition = function (...how) {
    const transition = start.apply(this, how);
    transition.ready.then(() => { fades += document.getAnimations().some(({ effect }) => effect.pseudoElement?.startsWith('::view-transition-new')) ? 1 : 0; }, () => {});
    return transition;
  };
  const look = () => { window.noteRise(); requestAnimationFrame(look); };
  look();
}

/** In the page: does `act`, then notes each frame's state until `path` shows its heading, for a second after and until nothing rises. */
function watch({ act, path, parts, least = 400 }) {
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
      const state = !(main?.getBoundingClientRect().height >= least) ? 'empty' : isOutline ? 'outline' : location.pathname === path && !oldHeading.isConnected && main.querySelector('h1') ? 'content' : 'old page';
      if (states.at(-1) !== state) states.push(state);
      if (state === 'outline') { outlineAt ??= now; places.outline ??= place(); }
      if (state === 'content') { contentAt ??= now; places.content = place(); if (scrolls.at(-1) !== Math.round(scrollY)) scrolls.push(Math.round(scrollY)); }
      if (now - (contentAt ?? start + 14000) < 1000 || (window.noteRise() && now - start < 20000)) return requestAnimationFrame(look);
      // WebKit reports no shifts: there the places alone speak.
      const shift = shifts.filter((entry) => entry.startTime > outlineAt).reduce((sum, entry) => sum + entry.value, 0);
      done({ states, places, shift, scrolls, ...window.rose() });
    };
    if (act !== 'tap') history[act]();
    else document.querySelector('[data-tap]').click();
    look();
  });
}

const contextOf = async (browser, viewport, options) => {
  const context = await browser.newContext({ viewport, isMobile: viewport.width < 1024, hasTouch: viewport.width < 1024, locale: 'vi-VN', ...options });
  await context.addInitScript(noteRises);
  return context;
};

/** The page a link leads to, opened as a visit's first page: it stands there from its first frame. */
async function firstPageFaults(browser, base, viewport, move) {
  const context = await contextOf(browser, viewport);
  try {
    const page = await context.newPage();
    await page.goto(base + move.to);
    // React has taken the cards over: a rise would begin now.
    await page.waitForFunction(() => Object.keys(document.querySelector('[data-arrive="each"] > *, [data-arrive="true"]') ?? {}).some((key) => key.startsWith('__reactFiber')), null, { timeout: 20000 });
    await wait(STANDS);
    const { rose, groups } = await page.evaluate(() => window.rose());
    return [...groups.some(({ name, inView }) => risingOn(viewport, move).includes(name) && inView === 0) ? ['nothing in the first view is marked to rise'] : [], ...rose ? [`${rose} parts rise on a first page`] : []];
  } catch (error) {
    return [`not checked to the end: ${error.message.split('\n')[0]}`];
  } finally {
    await context.close();
  }
}

const risingOn = (viewport, move) => (move.isPhoneStill && viewport.width < 1024 ? [] : move.rising);

/** In the page: a link to a page no other links to, taken as Next's own link is. Gone once tapped, or it stands in the next page too. */
function addLink(to) {
  const link = Object.assign(document.createElement('a'), { href: to, textContent: to });
  link.addEventListener('click', (event) => { event.preventDefault(); link.remove(); window.next.router.push(to); });
  document.querySelector('main').append(link);
  window.next.router.prefetch(to);
}

/** From a Search that finds nothing, its outline gone, to the next ones by the words offered: the tab names each, and the one before again after Back. */
async function searchFaults(browser, base, viewport) {
  const context = await contextOf(browser, viewport);
  try {
    const page = await context.newPage();
    const isNamed = (words) => page.waitForFunction((title) => document.title === title, searchTitle(words), { timeout: 10000 }).then(() => [], async () => [`the tab reads "${await page.title()}" for “${words}”`]);
    const faults = [];
    await page.goto(`${base}/vi/search?q=${SEARCHES[0]}`);
    faults.push(...await isNamed(SEARCHES[0]));
    await page.getByRole('main').getByRole('link', { name: SEARCHES[1], exact: true }).waitFor();
    if (await page.locator('main [data-slot="skeleton"]').count()) faults.push('an outline is left on a Search that finds nothing');
    await page.getByRole('main').getByRole('link', { name: SEARCHES[1], exact: true }).click();
    faults.push(...await isNamed(SEARCHES[1]));
    await page.locator(SEARCH_BUTTON).click();
    await page.getByRole('dialog').getByRole('link', { name: SEARCHES[2], exact: true }).first().click();
    faults.push(...await isNamed(SEARCHES[2]));
    await page.goBack();
    faults.push(...await isNamed(SEARCHES[1]));
    return faults;
  } catch (error) {
    return [`not checked to the end: ${error.message.split('\n')[0]}`];
  } finally {
    await context.close();
  }
}

/** One tap and the way back. `isAhead`: the tap comes while the browser is still reading the link ahead, and a second one on the outline. `isStill`: under reduced motion. `down`: how far down the page stands at the tap, instead of with the link in the middle. */
async function faultsOf(browser, base, viewport, move, { isAhead = false, isStill = false, down }) {
  const context = await contextOf(browser, viewport, { reducedMotion: isStill ? 'reduce' : 'no-preference' });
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
    const { pathname: path, searchParams: query } = new URL(move.to, base);
    const isLinksOwn = (url) => url.pathname === path && url.searchParams.size === query.size + 1 && url.searchParams.has('_rsc') && [...query].every(([key, value]) => url.searchParams.get(key) === value);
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
        // An impatient second tap, on the outline: the page still rises.
        if (isAhead) await page.evaluate(() => document.querySelector('main').click());
        await wait(STANDS);
      } else if (isAhead) {
        held();
        await isTapped;
        await wait(STANDS);
      }
      await route.continue().catch(() => {});
    });
    // React has taken the page over once a link of it is read ahead; before, it would find an added link the server never sent.
    const isTakenOver = move.isUnlinked && page.waitForRequest((request) => !!request.headers()['next-router-prefetch']);
    await page.goto(base + move.from);
    if (move.isUnlinked) {
      await isTakenOver;
      await page.evaluate(addLink, move.to);
    }
    // From where the page stands: what opens may hold it still.
    if (move.opens) {
      await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), down);
      await page.locator(move.opens).click();
    }
    const link = page.locator(`:is(main, [role="dialog"]) a[href="${move.to}"]:visible`).first();
    await link.evaluate((element) => { element.scrollIntoView({ block: 'center', behavior: 'instant' }); element.dataset.tap = ''; });
    if (!await Promise.race([isAhead ? isHeld.then(() => true) : isRead, wait(10000)])) throw new Error('the link was not read ahead');
    if (!isAhead) await wait(STANDS);
    if (down) await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), down);
    const left = await page.evaluate(() => Math.round(scrollY));
    must(!down || left === down, `the page tapped on stands at ${left}, not at ${down}`);

    const watching = page.evaluate(watch, { act: 'tap', path, parts: move.parts, least: move.least });
    tapped();
    const there = await watching;
    const order = there.states.filter((state) => state !== 'old page').join(', ');
    must(order === 'outline, content', `after the tap: ${order || 'nothing new'}; not the outline, then the content`);
    must(there.shift === 0, `the layout shifts by ${there.shift} from outline to content`);
    const [outline = [], content = []] = [there.places.outline, there.places.content];
    must(outline.length > 1 && outline.length === content.length, `${outline.length} parts in the outline, ${content.length} in the page`);
    outline.forEach((box, i) => must(box.slice(0, move.sides).every((side, k) => Math.abs(side - content[i]?.[k]) <= 1), `part ${i} (left, top, width, height) is ${box} in the outline, ${content[i]} in the page`));
    must(there.scrolls.every((place) => place === 0), `the page opens at ${there.scrolls.slice(0, 5).join(', ')}, not at its top`);
    must(there.fades > 0, 'the page fade does not play');
    if (move.title) must(await page.waitForFunction((title) => document.title === title, move.title, { timeout: 5000 }).then(() => true, () => false), `the tab reads "${await page.title()}", not "${move.title}"`);
    if (isStill) must(there.rose === 0, `${there.rose} parts rise under reduced motion`);
    else {
      there.groups.filter(({ name }) => risingOn(viewport, move).includes(name)).forEach(({ name, inView, wrong, delays }) => {
        must(inView > 0 && wrong === 0, `${name}: ${inView} in the first view, ${wrong} that rose outside it or stood still in it`);
        must(delays.every((delay, k) => k === 0 || delay > delays[k - 1]), `${name} do not rise one after the other by their place: they wait ${delays.join(', ')} s`);
      });
    }

    const back = await page.evaluate(watch, { act: 'back', path: move.from, parts: move.parts, least: move.least });
    must(back.states.filter((state) => state !== 'old page').join() === 'content', `Back shows ${back.states.join(', ')}; not the page alone`);
    must(back.scrolls.every((place) => Math.abs(place - left) <= 1), `Back stands at ${back.scrolls.slice(0, 5).join(', ')}${back.scrolls.length > 5 ? ` ... ${back.scrolls.at(-1)}` : ''}; not at ${left} from its first frame`);
    must(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior) === (isStill ? 'auto' : 'smooth'), 'after Back the page does not scroll as before');
    const forward = await page.evaluate(watch, { act: 'forward', path, parts: move.parts, least: move.least });
    must(forward.rose === there.rose, `${forward.rose - there.rose} parts rise after Forward`);
    // Back to the page that rose: `from` marks nothing.
    const onward = await page.locator(`${move.onward}:visible`).first().evaluate((element) => { element.dataset.tap = ''; return element.pathname; });
    const next = await page.evaluate(watch, { act: 'tap', path: onward, parts: move.parts });
    const again = await page.evaluate(watch, { act: 'back', path, parts: move.parts, least: move.least });
    must(again.states.at(-1) === 'content' && again.rose === next.rose, `${again.rose - next.rose} parts rise after Back; it shows ${again.states.join(', ')}`);
  } catch (error) {
    faults.push(`not checked to the end: ${error.message.split('\n')[0]}`);
  }
  await context.close();
  return faults;
}

const site = process.argv[2] ? { base: process.argv[2] } : await startSite(process.env.PORT ?? '3932');
const failures = [];
let visits = 0;
try {
  await Promise.all(['chromium', 'webkit'].map(async (name) => {
    const browser = await playwright[name].launch();
    await Promise.all(SIZES.map(async (viewport) => {
      visits++;
      failures.push(...(await searchFaults(browser, site.base, viewport)).map((fault) => `Search to Search, ${name}, ${viewport.width}: ${fault}`));
    }));
    const checkAt = async (move, viewport) => {
      const checks = {
        'opened first': () => firstPageFaults(browser, site.base, viewport, move),
        'tapped once read ahead': () => faultsOf(browser, site.base, viewport, move, {}),
        'tapped during the read-ahead and again on the outline': () => faultsOf(browser, site.base, viewport, move, { isAhead: true }),
        // So little that the new page's title, above its loading screen, is still in sight: Next would leave it cut off (#607).
        'tapped from a little way down': () => faultsOf(browser, site.base, viewport, move, { down: 150 }),
        'tapped under reduced motion': () => faultsOf(browser, site.base, viewport, move, { isStill: true }),
      };
      const ways = Object.entries(checks).filter(([how]) => !move.isBrief || ['opened first', 'tapped from a little way down'].includes(how));
      await Promise.all(ways.map(async ([how, check]) => {
        visits++;
        failures.push(...(await check()).map((fault) => `${move.name}, ${name}, ${viewport.width}, ${how}: ${fault}`));
      }));
    };
    // A brief move at both widths at once: four pages a browser, fewer than a whole move opens at one width.
    for (const move of MOVES) {
      const sizes = move.isPhoneOnly ? [SIZES[0]] : SIZES;
      if (move.isBrief) await Promise.all(sizes.map((viewport) => checkAt(move, viewport)));
      else for (const viewport of sizes) await checkAt(move, viewport);
    }
    await browser.close();
  }));
} finally {
  site.server?.kill();
}
console.log(failures.length ? failures.join('\n') : `${visits} visits: the outline, then the page, its first view rising, and Back to the same place`);
process.exitCode = failures.length ? 1 : 0;
