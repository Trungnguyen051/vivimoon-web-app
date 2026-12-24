// Taps a link of a built app (`npm run build` first) as a shopper does and looks at every frame until the page is there
// (spec #585): never an empty page, the outline before the content and of its size, the page at its top, the first view rising in part after part, its pictures
// fading in, and Back at the same place from its first frame with no outline. On a visit's first page no picture in the first view waits. Nothing rises there,
// after Back or Forward, or under reduced motion.
// Then it changes the Listing in place (a page number, a filter, a sort, a picture view): the lenses dim on the tap, the new cards alone rise, a page
// number lands at the top of the list, and Back stands at the same place with nothing rising.
// It asserts order and shape, never a time. `node scripts/tap-pages.mjs [address]` taps a site that already runs, a preview say.
import * as playwright from 'playwright';
import { startSite } from './site-pages.mjs';

const LIST = '/vi/collection/all-lenses';
/** Each move: the page tapped on, the page the link leads to, the start of the address of a link in it (`onward`, to come Back from), and the parts that stand in the same place in its outline and in the page. */
const MOVES = [
  { name: 'Products Home to Listing', from: '/vi/products', to: LIST, onward: '/vi/product/', parts: 'main, main [data-filters] [class*="lg:grid-cols-3"] > *' },
];
/** Each change of the Listing in place: the param it writes and the tap. The list dims and its cards rise, but for `isPicturesOnly`. */
const CHANGES = [
  { name: 'page 2', param: 'page', tap: (page) => page.locator('main nav a[href*="page=2"]').first().click() },
  {
    name: 'a filter', param: 'color', async tap(page, isPhone) {
      if (!isPhone) return page.locator('aside button[aria-pressed]').first().click();
      await page.getByRole('button', { name: 'Bộ lọc', exact: true }).click();
      await page.locator('[role="dialog"] button[aria-pressed]').first().click();
      await page.getByRole('button', { name: 'Áp dụng', exact: true }).click();
    },
  },
  {
    name: 'a sort', param: 'sort', async tap(page) {
      await page.locator('main [role="combobox"]:visible').last().click();
      await page.getByRole('option').nth(3).click();
    },
  },
  { name: 'a picture view', param: 'view', isPicturesOnly: true, tap: (page) => page.getByRole('button', { name: 'Ảnh mẫu', exact: true }).click() },
];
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
  const seenWaiting = new Set();
  const notePictures = () => document.querySelectorAll('main img[data-fade="waiting"]').forEach((picture) => { if (getComputedStyle(picture).opacity !== '0') seenWaiting.add(picture); });
  window.noteRise = () => [...document.querySelectorAll(Object.values(GROUPS).join())].filter((part) => {
    const { translate, opacity, animationDelay } = getComputedStyle(part);
    const isRising = parseFloat(translate.split(' ')[1] ?? 0) > 0 || opacity !== '1';
    if (isRising && !delays.has(part)) delays.set(part, parseFloat(animationDelay));
    return isRising;
  }).length > 0;
  const isInView = (box) => box.width > 0 && box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
  // Once all stands still, so that each box is the part's own place.
  window.rose = () => ({
    rose: delays.size, fades, seenWaiting: seenWaiting.size,
    // Those in the first view that wait hidden or have faded in (`FadeImage`).
    pictures: [...document.querySelectorAll('main img[data-fade]')].filter((picture) => isInView(picture.getBoundingClientRect())).length,
    groups: Object.entries(GROUPS).map(([name, selector]) => {
      const parts = [...document.querySelectorAll(selector)].map((part) => {
        const box = part.getBoundingClientRect();
        return { delay: delays.get(part), top: Math.round(box.top), left: box.left, isInView: isInView(box) };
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
  const look = () => { window.noteRise(); notePictures(); requestAnimationFrame(look); };
  look();
}

/** In the page: does `act`, then notes each frame's state until `path` shows its heading, for a second after and until nothing rises. */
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

/** In the page: notes each new state of the list, frame by frame, in `window.frames`; `window.isCalm()` tells whether it stands still. */
function watchList() {
  const grid = document.querySelector('[data-arrive="each"]');
  window.frames = [];
  const look = () => {
    const now = {
      first: document.querySelector('[data-arrive="each"] a[href*="/product/"]')?.pathname, y: Math.round(scrollY), dim: getComputedStyle(grid).opacity,
      isOutline: !!document.querySelector('main [data-slot="skeleton"]'), isSameGrid: grid.isConnected,
      isFrameRising: !!document.querySelector('[data-arrive="true"][data-arriving]'),
    };
    if (JSON.stringify(now) !== JSON.stringify(window.frames.at(-1))) window.frames.push(now);
    requestAnimationFrame(look);
  };
  look();
  window.isCalm = () => getComputedStyle(grid).opacity === '1' && !window.noteRise();
}

/** One change of the Listing in place, and for a page number the way back. */
async function changeFaults(browser, base, viewport, change, { isStill = false } = {}) {
  const context = await contextOf(browser, viewport, { reducedMotion: isStill ? 'reduce' : 'no-preference' });
  // The width's mark is right from the start, or the list would ask for its size as it opens.
  await context.addCookies([{ name: 'vivimoon-desktop', value: viewport.width >= 1024 ? '1' : '0', url: base }]);
  const faults = [];
  const must = (isTrue, what) => isTrue || faults.push(what);
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    page.on('pageerror', (error) => faults.push(`page error: ${error.message.split('\n')[0]}`));
    const isDimmed = () => getComputedStyle(document.querySelector('[data-arrive="each"]')).opacity === '0.5';
    await page.route((url) => url.pathname === LIST && url.searchParams.has(change.param) && url.searchParams.has('_rsc'), async (route) => {
      if (!route.request().headers()['next-router-prefetch']) {
        if (!change.isPicturesOnly) await page.waitForFunction(isDimmed, null, { timeout: GIVE_UP }).catch(() => {});
        await wait(STANDS);
      }
      await route.continue().catch(() => {});
    });
    await page.goto(base + LIST);
    await page.waitForFunction(isAwake);
    if (change.param === 'page') await page.locator('main nav a[href*="page=2"]').first().evaluate((link) => link.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.evaluate(watchList);
    const left = await page.evaluate(() => window.frames[0]);
    await change.tap(page, viewport.width < 1024);
    await page.waitForFunction((param) => new URLSearchParams(location.search).has(param), change.param);
    // Two frames: the rise begins in the first one the new address is in.
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    await page.waitForFunction(() => window.isCalm());
    const { frames, groups, rose, pictures } = await page.evaluate(() => ({ frames: window.frames, ...window.rose() }));
    must(frames.every(({ isOutline, isSameGrid }) => !isOutline && isSameGrid), 'the list is drawn anew, or its outline shows');
    must(!frames.some(({ isFrameRising }) => isFrameRising), 'the frame round the cards rises');
    must(frames.some(({ dim }) => dim === '0.5') === !change.isPicturesOnly, change.isPicturesOnly ? 'the list dims' : 'the list does not dim on the tap');
    const { inView, wrong, delays } = groups.find(({ name }) => name === 'cards');
    if (change.isPicturesOnly) must(pictures > 0, 'no picture in the first view fades in');
    if (isStill || change.isPicturesOnly) must(rose === 0, `${rose} parts rise`);
    else {
      must(inView > 0 && wrong === 0, `${inView} cards in the first view, ${wrong} that rose outside it or stood still in it`);
      must(delays.every((delay, k) => k === 0 || delay > delays[k - 1]), `the cards do not rise one after the other by their place: they wait ${delays.join(', ')} s`);
    }
    if (change.param === 'page') {
      const landed = [...new Set(frames.filter(({ first }) => first !== left.first).map(({ y }) => y))];
      must(landed.length === 1 && landed[0] < left.y, `page 2 shows at ${landed.join(', ') || 'no place'}, tapped at ${left.y}`);
      const [top, header] = await page.evaluate(() => [document.querySelector('[data-arrive="each"]').getBoundingClientRect().top, document.querySelector('header').getBoundingClientRect().bottom]);
      must(top >= header && top < viewport.height, `the first lens of page 2 stands at ${Math.round(top)}, the header ends at ${Math.round(header)}`);
      await page.evaluate(() => { window.frames = []; history.back(); });
      await page.waitForFunction(() => !location.search);
      await wait(STANDS);
      const back = await page.evaluate(() => ({ frames: window.frames, rose: window.rose().rose }));
      const stood = back.frames.filter(({ first }) => first === left.first);
      must(stood.length > 0 && stood.every(({ y }) => Math.abs(y - left.y) <= 1), `Back to page 1 stands at ${stood.map(({ y }) => y).join(', ')}, not at ${left.y}`);
      must(back.rose === rose && back.frames.every(({ dim }) => dim === '1'), `${back.rose - rose} cards rise after Back, or the list dims`);
    }
  } catch (error) {
    faults.push(`not checked to the end: ${error.message.split('\n')[0]}`);
  }
  await context.close();
  return faults;
}

const contextOf = async (browser, viewport, options) => {
  const context = await browser.newContext({ viewport, isMobile: viewport.width < 1024, hasTouch: viewport.width < 1024, locale: 'vi-VN', ...options });
  await context.addInitScript(noteRises);
  return context;
};

/** In the page: React has taken the cards over, so a rise would begin now and a tap is heard. */
const isAwake = () => Object.keys(document.querySelector('[data-arrive="each"] > *') ?? {}).some((key) => key.startsWith('__reactFiber'));

/** The page a link leads to, opened as a visit's first page: it stands there from its first frame. */
async function firstPageFaults(browser, base, viewport, move) {
  const context = await contextOf(browser, viewport);
  try {
    const page = await context.newPage();
    await page.goto(base + move.to);
    await page.waitForFunction(isAwake, null, { timeout: 20000 });
    await wait(STANDS);
    const { rose, groups, pictures, seenWaiting } = await page.evaluate(() => window.rose());
    return [...groups.some(({ inView }) => inView === 0) ? ['nothing in the first view is marked to rise'] : [], ...rose ? [`${rose} parts rise on a first page`] : [], ...pictures ? [`${pictures} pictures in the first view of a first page wait for the script`] : [], ...seenWaiting ? [`${seenWaiting} pictures are seen while they wait`] : []];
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
    await page.goto(base + move.from);
    const link = page.locator(`main a[href="${move.to}"]:visible`).first();
    await link.evaluate((element) => { element.scrollIntoView({ block: 'center', behavior: 'instant' }); element.dataset.tap = ''; });
    if (!await Promise.race([isAhead ? isHeld.then(() => true) : isRead, wait(10000)])) throw new Error('the link was not read ahead');
    if (!isAhead) await wait(STANDS);
    if (down) await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), down);
    const left = await page.evaluate(() => Math.round(scrollY));
    must(!down || left === down, `the page tapped on stands at ${left}, not at ${down}`);

    const watching = page.evaluate(watch, { act: 'tap', path: move.to, parts: move.parts });
    tapped();
    const there = await watching;
    const order = there.states.filter((state) => state !== 'old page').join(', ');
    must(order === 'outline, content', `after the tap: ${order || 'nothing new'}; not the outline, then the content`);
    must(there.shift === 0, `the layout shifts by ${there.shift} from outline to content`);
    const [outline = [], content = []] = [there.places.outline, there.places.content];
    must(outline.length > 1 && outline.length === content.length, `${outline.length} parts in the outline, ${content.length} in the page`);
    outline.forEach((box, i) => must(box.every((side, k) => Math.abs(side - content[i]?.[k]) <= 1), `part ${i} (left, top, width, height) is ${box} in the outline, ${content[i]} in the page`));
    must(there.scrolls.every((place) => place === 0), `the page opens at ${there.scrolls.slice(0, 5).join(', ')}, not at its top`);
    must(there.fades > 0, 'the page fade does not play');
    must(there.pictures > 0, 'no picture in the first view fades in');
    must(there.seenWaiting === 0, `${there.seenWaiting} pictures are seen while they wait, and fade out before they fade in`);
    if (isStill) must(there.rose === 0, `${there.rose} parts rise under reduced motion`);
    else {
      there.groups.forEach(({ name, inView, wrong, delays }) => {
        must(inView > 0 && wrong === 0, `${name}: ${inView} in the first view, ${wrong} that rose outside it or stood still in it`);
        must(delays.every((delay, k) => k === 0 || delay > delays[k - 1]), `${name} do not rise one after the other by their place: they wait ${delays.join(', ')} s`);
      });
    }

    const back = await page.evaluate(watch, { act: 'back', path: move.from, parts: move.parts });
    must(back.states.filter((state) => state !== 'old page').join() === 'content', `Back shows ${back.states.join(', ')}; not the page alone`);
    must(back.scrolls.every((place) => Math.abs(place - left) <= 1), `Back stands at ${back.scrolls.slice(0, 5).join(', ')}${back.scrolls.length > 5 ? ` ... ${back.scrolls.at(-1)}` : ''}; not at ${left} from its first frame`);
    must(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior) === (isStill ? 'auto' : 'smooth'), 'after Back the page does not scroll as before');
    const forward = await page.evaluate(watch, { act: 'forward', path: move.to, parts: move.parts });
    must(forward.rose === there.rose, `${forward.rose - there.rose} parts rise after Forward`);
    // Back to the page that rose: `from` marks nothing.
    const onward = await page.locator(`main a[href^="${move.onward}"]:visible`).first().evaluate((element) => { element.dataset.tap = ''; return element.pathname; });
    const next = await page.evaluate(watch, { act: 'tap', path: onward, parts: move.parts });
    const again = await page.evaluate(watch, { act: 'back', path: move.to, parts: move.parts });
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
    for (const move of MOVES) for (const viewport of SIZES) {
      const checks = {
        'opened first': () => firstPageFaults(browser, site.base, viewport, move),
        'tapped once read ahead': () => faultsOf(browser, site.base, viewport, move, {}),
        'tapped during the read-ahead and again on the outline': () => faultsOf(browser, site.base, viewport, move, { isAhead: true }),
        // So little that the new page's title, above its loading screen, is still in sight: Next would leave it cut off (#607).
        'tapped from a little way down': () => faultsOf(browser, site.base, viewport, move, { down: 150 }),
        'tapped under reduced motion': () => faultsOf(browser, site.base, viewport, move, { isStill: true }),
      };
      await Promise.all(Object.entries(checks).map(async ([how, check]) => {
        visits++;
        failures.push(...(await check()).map((fault) => `${move.name}, ${name}, ${viewport.width}, ${how}: ${fault}`));
      }));
    }
    for (const viewport of SIZES) {
      const visit = async (change, how, options) => {
        visits++;
        failures.push(...(await changeFaults(browser, site.base, viewport, change, options)).map((fault) => `Listing to ${change.name}, ${name}, ${viewport.width}${how}: ${fault}`));
      };
      await Promise.all([...CHANGES.map((change) => visit(change, '')), visit(CHANGES[0], ', under reduced motion', { isStill: true })]);
    }
    await browser.close();
  }));
} finally {
  site.server?.kill();
}
console.log(failures.length ? failures.join('\n') : `${visits} visits: the outline, then the page, its first view rising, its pictures fading in, and Back to the same place; the Listing in place dims, then its cards rise`);
process.exitCode = failures.length ? 1 : 0;
