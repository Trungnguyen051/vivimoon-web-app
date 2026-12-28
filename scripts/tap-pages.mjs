// Taps a link of a built app (`npm run build` first) as a shopper does and looks at every frame until the page is there
// (spec #585): never an empty page, the outline before the content and of its size, the page at its top, the first view rising in part after part, its
// pictures fading in (a lens card's grows with the outline), and Back at the same place from its first frame with no outline. On a visit's first page no picture in the first view waits. Nothing rises there, after Back or Forward, or under reduced motion.
// Then it changes the Listing (a page number, a filter, a sort, a picture view), Search (a sort), Orders, Vouchers (a tab) and Knowledge (a theme, words, more rows) in place: the list dims on the tap, but for more rows, the new cards alone rise, a page
// number lands at the top of the list, and Back stands at the same place with nothing rising.
// It asserts order and shape, never a time. `node scripts/tap-pages.mjs [address]` taps a site that already runs, a preview say.
// `MINUTES=15` repeats the whole check that long, which is how a change to it is proven (`tap-repeat.yml`, docs/agents/checks.md).
import { readFileSync } from 'node:fs';
import * as playwright from 'playwright';
import { MEMBER, startSite } from './site-pages.mjs';

const CRUMB = 'main nav[aria-label] a';
const HOME = 'header a[href="/vi/home"]';
const SEARCH_BUTTON = 'header button[aria-label="Tìm kiếm..."]';
const searchTitle = (words) => `Kết quả tìm kiếm cho “${words}” | Vivimoon`;
const LIST = '/vi/collection/all-lenses';
/**
 * Each move: the page tapped on, the page the link leads to, a link in it (`onward`, to come Back from), the parts that stand in the
 * same place in its outline and in the page, and the groups that rise there. `isMember`: signed in. `isInPhoneMenu`: on a phone the link is in the Account Menu. `isGrowing`: the tapped card's picture grows into the page's. `isSeen`: the page tapped on has shown the pictures already.
 * `sides`: 3 leaves out a part's height, which is the
 * text's own. `least`: the least height of the page. `title`: the browser tab's, in the end. `opens`: the button to press first.
 * `isUnlinked`: no page of the sample data links there, so the check adds a link. `isPhoneOnly`: only a phone draws the link.
 * `isPhoneStill`: a phone's first view holds only what stands above the loading screen, so nothing rises there and no picture has to fade in.
 * `needsNoFade`: its first view has no picture, or one read ahead with the link, which stands at once. `isBrief`: only the two ways that differ from page to page.
 */
const MOVES = [
  { name: 'Products Home to Listing', from: '/vi/products', to: LIST, onward: 'main a[href^="/vi/product/"]', parts: 'main, main [data-filters] [class*="lg:grid-cols-3"] > *', rising: ['single parts', 'cards'] },
  {
    // The picture, the thumbnails, and beside them the name, the spec line and the whole buy box.
    name: 'Listing to product page', isGrowing: true, from: LIST, to: '/vi/product/aqua-daily-clear', onward: 'main a[href^="/vi/collection/"]',
    parts: 'main [data-handle="gallery-picture"], main [data-handle="gallery-picture"] + * > *, main [class~="gap-1.5"][class~="lg:gap-3"] > *', rising: ['single parts'],
  },
  {
    // The Account Menu's rows stand beside the page on desktop. The title, the tabs and the first order: how many follow is the member's.
    name: 'Account info to orders', isMember: true, from: '/vi/account/profile', to: '/vi/account/orders', isInPhoneMenu: true, onward: 'main a[href^="/vi/account/orders/"]',
    parts: 'main [data-slot="title-bar"], main :is([data-tabs], [data-slot="tab-links"]), main [data-tabs] + *, main [data-scroll-away] + ul > li:first-child', rising: ['single parts', 'cards'],
  },
  {
    // The code and date, and the cards: steps, lines and delivery. The order stands far down the list.
    name: 'Orders to one order', isMember: true, isSeen: true, from: '/vi/account/orders', to: '/vi/account/orders/order-seed-4', onward: 'header a[href="/vi/home"]',
    parts: 'main .items-start > .flex-col:first-child, main [class*="lg:rounded-[20px]"], main [class*=" rounded-[20px]"]', rising: ['single parts'],
  },
  {
    name: 'Products Home to Search', isBrief: true, from: '/vi/products', to: '/vi/search?q=Gray', opens: SEARCH_BUTTON, onward: 'main a[href^="/vi/product/"]', title: searchTitle('Gray'),
    parts: 'main [class*="lg:grid-cols-4"] > :first-child, main [class*="md:grid-cols-2"] > :first-child', rising: ['single parts', 'cards'],
  },
  {
    name: 'Article to Knowledge', isBrief: true, from: '/vi/articles/mau-lens-hop-tong-da-vang', to: '/vi/articles', onward: HOME,
    parts: 'main [class*="lg:w-[calc((100%-36px)/4)]"]:first-child, main .grid-cols-3 > :first-child, main .divide-y > :first-child', sides: 3, isPhoneStill: true, rising: ['single parts'],
  },
  {
    name: 'Knowledge to Article', isBrief: true, needsNoFade: true, from: '/vi/articles', to: '/vi/articles/lens-khoa-am-hay-lens-cho-mat-tho', onward: CRUMB,
    parts: 'main h1, main .max-w-200', sides: 3, rising: ['cards'],
  },
  {
    name: 'Support to accessories', isBrief: true, needsNoFade: true, isUnlinked: true, from: '/vi/support', to: '/vi/collection/accessories', onward: HOME, title: 'Phụ kiện | Vivimoon',
    parts: 'main, main .pb-34', least: 150, rising: ['single parts'],
  },
  {
    name: 'Support to Guide', isBrief: true, isUnlinked: true, from: '/vi/support', to: '/vi/support/guides/cach-deo-va-thao-lens', onward: CRUMB,
    parts: 'main h1, main [class*="200px_1fr"]:not([class*="200px_1fr"] ~ *) > :first-child', rising: ['single parts', 'cards'],
  },
  {
    name: 'Support to Policy', isBrief: true, needsNoFade: true, from: '/vi/support', to: '/vi/support/policies/returns-warranty', onward: CRUMB,
    parts: 'main h1, main .max-w-200', sides: 3, rising: ['cards'],
  },
];
async function pickSort(page) {
  await page.locator('main [role="combobox"]:visible').last().click();
  await page.getByRole('option').nth(3).click();
}
/**
 * Each change of the Listing in place, or of the page it is `on`: the param it writes and the `link` tapped, or the `tap` itself. The list
 * dims and its cards rise, but for `isPicturesOnly`, and for `isLonger`: that one dims nothing, and only the cards it adds rise.
 */
const CHANGES = [
  { name: 'page 2', param: 'page', link: 'main nav a[href*="page=2"]' },
  {
    name: 'a filter', param: 'color', async tap(page, isPhone) {
      if (!isPhone) return page.locator('aside button[aria-pressed]').first().click();
      await page.getByRole('button', { name: 'Bộ lọc', exact: true }).click();
      // Not while the sheet slides up: the finger would come down on the pill and up beside it, which is no tap (2 of 2849 on a busy machine).
      await page.waitForFunction(() => document.querySelector('[role="dialog"]')?.getBoundingClientRect().bottom <= innerHeight);
      await page.locator('[role="dialog"] button[aria-pressed]').first().click();
      await page.getByRole('button', { name: 'Áp dụng', exact: true }).click();
    },
  },
  { name: 'a sort', param: 'sort', tap: pickSort },
  { name: 'a sort', on: '/vi/search?q=Gray&tab=lens', param: 'sort', tap: pickSort },
  { name: 'a picture view', param: 'view', isPicturesOnly: true, tap: (page) => page.getByRole('button', { name: 'Ảnh mẫu', exact: true }).click() },
  // The sample member's orders fill one page, and the sample Articles one of desktop's: no page 2 to tap (#619).
  { name: 'a tab', on: '/vi/account/orders', isMember: true, param: 'status', link: 'main a[href$="status=delivered"]' },
  { name: 'a tab', on: '/vi/account/vouchers', isMember: true, param: 'tab', link: 'main a[href$="tab=used"]' },
  { name: 'a theme', on: '/vi/articles', isPhoneOnly: true, param: 'theme', link: 'main a[href$="theme=natural"]' },
  { name: 'words', on: '/vi/articles', isPhoneOnly: true, param: 'q', tap: (page) => page.locator('main input[type="search"]').fill('lens').then(() => page.keyboard.press('Enter')) },
  { name: 'more rows', on: '/vi/articles', isPhoneOnly: true, isLonger: true, param: 'shown', link: 'main a[href*="shown=12"]' },
];
/** The header's button that opens the Account Menu. */
const ACCOUNT_BUTTON = 'header button[aria-label="Tài khoản của tôi"]';
/** Searches differ in the query alone, which Next once lost: the tab then kept the last one's title (#563). */
const SEARCHES = ['zzzz', 'Gray', 'Trong suốt'];
const SIZES = [{ width: 375, height: 812 }, { width: 1440, height: 900 }];
/** How long what is on screen stands before the next answer is let through, so that a frame shows it. */
const STANDS = 500;
/** The page's answer waits for the outline this long; then it goes through and the missing outline is the fault. */
const GIVE_UP = 8000;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const OWN_LINES = readFileSync(new URL(import.meta.url), 'utf8').split('\n');

/** In the page: where things stand, for the line of a wait or tap that failed. `data-tap` marks the link it was about. */
function standing() {
  const isReacts = (element) => Object.keys(element ?? {}).some((key) => key.startsWith('__reactFiber'));
  const list = document.querySelector('[data-arrive="each"]'), link = document.querySelector('[data-tap]'), box = link?.getBoundingClientRect();
  const hit = box && document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
  return {
    address: location.pathname + location.search, y: Math.round(scrollY), h1: document.querySelector('main h1')?.textContent,
    isOutline: !!document.querySelector('main [data-slot="skeleton"]'), isRising: window.noteRise(),
    list: list && { dim: getComputedStyle(list).opacity, cards: list.children.length, first: list.querySelector('a')?.pathname, isAwake: isReacts(list.firstElementChild) },
    link: link && { box: [box.left, box.top, box.width, box.height].map(Math.round), isAwake: isReacts(link), isReported: window.reported.has(link), hit: link.contains(hit) ? 'itself' : hit?.outerHTML.slice(0, 80) ?? 'off the screen' },
    dialogs: [...document.querySelectorAll('[role="dialog"]')].map((dialog) => dialog.textContent.slice(0, 40)),
    // Without `watchList` the name is the browser's own.
    frames: Array.isArray(window.frames) ? window.frames.slice(-3) : undefined,
  };
}

/** The one line of a wait or tap that failed: which one, by its line in this file, what Playwright last tried, where the page stood and its last requests to Next. */
async function stuck(context, error) {
  // Without the colours Playwright puts in, and its empty lines.
  const [what, ...tries] = error.message.replace(/\u001b\[\d+m/g, '').split('\n').map((line) => line.trim()).filter(Boolean);
  const at = Number(error.stack.match(/tap-pages\.mjs:(\d+)/)?.[1]);
  const page = context.pages()[0];
  const stood = await Promise.race([page?.evaluate(standing).catch((reason) => reason.message.split('\n')[0]), wait(5000).then(() => 'the page does not answer')]);
  return `not checked to the end: ${what} At line ${at}: ${OWN_LINES[at - 1]?.trim().slice(0, 120)}${tries.length ? ` | tried: ${tries.slice(-8).join(' ')}` : ''} | stood: ${JSON.stringify(stood)} | requests: ${context.requests.slice(-16).join(', ')}`;
}

/** In the page, before its own scripts: `window.noteRise()` notes each marked part (`Arrive`) drawn faint or below its place now and tells whether there is one; a rise no frame was drawn of notes itself; `window.rose()` sums them up. */
function noteRises() {
  /** Each part that rose, with the delay it waited. Not its place frame by frame: on a busy machine WebKit reports an old one as a rise ends. */
  const delays = new Map();
  const GROUPS = { 'single parts': '[data-arrive="true"]', cards: '[data-arrive="each"] > *' };
  const seenWaiting = new Set();
  const notePictures = () => document.querySelectorAll('main img[data-fade="waiting"]').forEach((picture) => { if (getComputedStyle(picture).opacity !== '0') seenWaiting.add(picture); });
  /** The delay of a part drawn faint or below its place now; none when it stands. */
  const riseOf = (part) => {
    const { translate, opacity, animationDelay } = getComputedStyle(part);
    return parseFloat(translate.split(' ')[1] ?? 0) > 0 || opacity !== '1' ? parseFloat(animationDelay) : undefined;
  };
  window.noteRise = () => [...document.querySelectorAll(Object.values(GROUPS).join())].filter((part) => {
    const delay = riseOf(part);
    if (delay !== undefined && !delays.has(part)) delays.set(part, delay);
    return delay !== undefined;
  }).length > 0;
  // WebKit starts a rise at the time of its last frame: on a busy machine it can be over before one is drawn (run 52245423418). Then it counts
  // when it began faint or below, as it was marked, and the browser tells that it played.
  const marked = new Map();
  new MutationObserver((marks) => marks.forEach(({ target }) => { if ('arriving' in target.dataset && riseOf(target) !== undefined) marked.set(target, riseOf(target)); }))
    .observe(document, { subtree: true, attributeFilter: ['data-arriving'] });
  document.addEventListener('animationstart', ({ target, animationName }) => { if (animationName.startsWith('arrive') && marked.has(target) && !delays.has(target)) delays.set(target, marked.get(target)); });
  const isInView = (box) => box.width > 0 && box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
  /** The cards that stay as a list grows longer: right when they do not rise. */
  window.staying = new Set();
  // Once all stands still, so that each box is the part's own place.
  window.rose = () => ({
    rose: delays.size, fades, grew, seenWaiting: seenWaiting.size,
    // Those in the first view that wait hidden or have faded in (`FadeImage`).
    pictures: [...document.querySelectorAll('main img[data-fade]')].filter((picture) => isInView(picture.getBoundingClientRect())).length,
    groups: Object.entries(GROUPS).map(([name, selector]) => {
      const parts = [...document.querySelectorAll(selector)].map((part) => {
        const box = part.getBoundingClientRect();
        return { delay: delays.get(part), top: Math.round(box.top), left: box.left, isInView: isInView(box) && !window.staying.has(part) };
      }).sort((a, b) => a.top - b.top || a.left - b.left);
      return {
        name, inView: parts.filter(({ isInView }) => isInView).length,
        // Rose though the first view does not hold it, or did not though it does: which one, and where it stands.
        wrong: parts.flatMap(({ isInView, delay, top, left }, i) => (isInView === (delay !== undefined) ? [] : `${i + 1} of ${parts.length} at ${Math.round(left)}, ${top} ${isInView ? 'stood still' : 'rose'}`)),
        delays: parts.flatMap(({ delay }) => delay ?? []),
      };
    }),
  });
  // The page fade (`PageTransition`), counted as it begins: a busy machine may draw no frame of it.
  let fades = 0;
  /** What was on screen each time a card's picture began to grow into the page's (`picture-morph.tsx`). */
  const grew = [];
  const start = document.startViewTransition;
  document.startViewTransition = function (...how) {
    const transition = start.apply(this, how);
    transition.ready.then(() => {
      const names = document.getAnimations().map(({ effect }) => effect.pseudoElement ?? '');
      fades += names.some((name) => name.startsWith('::view-transition-new')) ? 1 : 0;
      if (names.some((name) => name.startsWith('::view-transition-group(product-picture'))) grew.push(document.querySelector('main [data-slot="skeleton"]') ? 'outline' : 'content');
    }, () => {});
    return transition;
  };
  const look = () => { window.noteRise(); notePictures(); requestAnimationFrame(look); };
  look();
  /** What the page has been told is on screen or off it: Next reads a link ahead by that. */
  window.reported = new WeakSet();
  const Observer = window.IntersectionObserver;
  window.IntersectionObserver = class extends Observer {
    constructor(callback, options) {
      super((entries, observer) => { callback(entries, observer); entries.forEach(({ target }) => window.reported.add(target)); }, options);
    }
  };
}

/** In the page: does `act`, then notes each frame's state until `path` shows its heading, for a second after and until nothing rises. */
function watch({ act, path, parts, least = 400 }) {
  return new Promise((done) => {
    const states = [], shifts = [], places = {}, scrolls = [], bars = new Set();
    // The address changes before the page does: until its heading is gone, the old page is still there.
    const oldHeading = document.querySelector('main h1');
    new PerformanceObserver((list) => shifts.push(...list.getEntries())).observe({ type: 'layout-shift' });
    const place = () => [...document.querySelectorAll(parts)].filter((part) => part.checkVisibility()).map((part) => {
      const box = part.getBoundingClientRect();
      return [box.left, box.top + scrollY, box.width, box.height].map(Math.round);
    });
    // How far the phone's buy bar stands off the screen's bottom.
    const noteBar = () => { const bar = document.querySelector('[data-buy-bar]'); if (bar && getComputedStyle(bar).position === 'fixed') bars.add(Math.round(innerHeight - bar.getBoundingClientRect().bottom)); };
    const start = performance.now();
    let outlineAt, contentAt;
    const look = () => {
      const now = performance.now(), main = document.querySelector('main');
      const isOutline = !!main?.querySelector('[data-slot="skeleton"]');
      const state = !(main?.getBoundingClientRect().height >= least) ? 'empty' : isOutline ? 'outline' : location.pathname === path && !oldHeading.isConnected && main.querySelector('h1') ? 'content' : 'old page';
      if (states.at(-1) !== state) states.push(state);
      // Shifts count from the outline's second frame: the change from the old page to the outline is a shift too, timed a few ms before
      // or after the first (4.4 ms after, run 52150394014).
      if (state === 'outline') { if (places.outline) outlineAt ??= now; places.outline ??= place(); }
      if (state === 'content') { contentAt ??= now; places.content = place(); if (scrolls.at(-1) !== Math.round(scrollY)) scrolls.push(Math.round(scrollY)); noteBar(); }
      if (now - (contentAt ?? start + 14000) < 1000 || (window.noteRise() && now - start < 20000)) return requestAnimationFrame(look);
      // WebKit reports no shifts: there the places alone speak.
      const shift = shifts.filter((entry) => entry.startTime > outlineAt).reduce((sum, entry) => sum + entry.value, 0);
      done({ states, places, shift, scrolls, bars: [...bars], ...window.rose() });
    };
    if (act !== 'tap') history[act]();
    else {
      // Its mark goes with the tap: a part that stays between pages (the Account Menu) would be tapped again.
      const link = document.querySelector('[data-tap]');
      delete link.dataset.tap;
      link.click();
    }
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

const wrongPlaces = (wrong) => (wrong.length ? ` (${wrong.join('; ')})` : '');

/** One change of a list in place, and for a page number the way back. */
async function changeFaults(browser, base, viewport, change, member, { isStill = false } = {}) {
  const { on = LIST } = change;
  const isDimming = !change.isPicturesOnly && !change.isLonger;
  const context = await contextOf(browser, viewport, { reducedMotion: isStill ? 'reduce' : 'no-preference' }, change.isMember && member);
  // The width's mark is right from the start, or the list would ask for its size as it opens.
  await context.addCookies([{ name: 'vivimoon-desktop', value: viewport.width >= 1024 ? '1' : '0', url: base }]);
  const faults = [];
  const must = (isTrue, what) => isTrue || faults.push(what);
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    page.on('pageerror', (error) => faults.push(`page error: ${error.message.split('\n')[0]}`));
    const isDimmed = () => getComputedStyle(document.querySelector('[data-arrive="each"]')).opacity === '0.5';
    await page.route((url) => url.pathname === new URL(on, base).pathname && url.searchParams.has(change.param) && url.searchParams.has('_rsc'), async (route) => {
      if (!route.request().headers()['next-router-prefetch']) {
        if (isDimming) await page.waitForFunction(isDimmed, null, { timeout: GIVE_UP }).catch(() => {});
        await wait(STANDS);
      }
      await route.continue().catch(() => {});
    });
    await page.goto(base + on);
    await page.waitForFunction(isAwake);
    const link = change.link && page.locator(`${change.link}:visible`).first();
    await link?.evaluate((element) => { element.scrollIntoView({ block: 'center', behavior: 'instant' }); element.dataset.tap = ''; });
    if (change.isLonger) await page.evaluate(() => { window.staying = new Set(document.querySelectorAll('[data-arrive="each"] > *')); });
    await page.evaluate(watchList);
    const left = await page.evaluate(() => window.frames[0]);
    // "More rows" is checked in every frame for a page that stands still, and its link is in the middle already. When a first try is blocked,
    // Playwright's next one scrolls it to the bottom edge, which reads as the page moving (from 1909 to 1521, run 52218618762). The other
    // taps keep Playwright's own scrolling: a tab can stand outside its row.
    await (link ? link.click(change.isLonger ? { scroll: 'none' } : {}) : change.tap(page, viewport.width < 1024));
    await page.waitForFunction((param) => new URLSearchParams(location.search).has(param), change.param);
    // Two frames: the rise begins in the first one the new address is in.
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    await page.waitForFunction(() => window.isCalm());
    const { frames, groups, rose, pictures } = await page.evaluate(() => ({ frames: window.frames, ...window.rose() }));
    must(frames.every(({ isOutline, isSameGrid }) => !isOutline && isSameGrid), 'the list is drawn anew, or its outline shows');
    must(!frames.some(({ isFrameRising }) => isFrameRising), 'the frame round the cards rises');
    must(frames.some(({ dim }) => dim === '0.5') === isDimming, isDimming ? 'the list does not dim on the tap' : 'the list dims');
    if (change.isLonger) must(frames.every(({ y }) => y === left.y), `the page moves from ${left.y} to ${frames.at(-1).y}`);
    const { inView, wrong, delays } = groups.find(({ name }) => name === 'cards');
    if (change.isPicturesOnly) must(pictures > 0, 'no picture in the first view fades in');
    if (isStill || change.isPicturesOnly) must(rose === 0, `${rose} parts rise`);
    else {
      must(inView > 0 && wrong.length === 0, `${inView} cards in the first view, ${wrong.length} that rose outside it or stood still in it${wrongPlaces(wrong)}`);
      must(delays.every((delay, k) => k === 0 || delay > delays[k - 1]), `the cards do not rise one after the other by their place: they wait ${delays.join(', ')} s`);
    }
    if (change.param === 'page') {
      const landed = [...new Set(frames.filter(({ first }) => first !== left.first).map(({ y }) => y))];
      must(landed.length === 1 && landed[0] < left.y, `page 2 shows at ${landed.join(', ') || 'no place'}, tapped at ${left.y}`);
      const [top, header] = await page.evaluate(() => [document.querySelector('[data-arrive="each"]').getBoundingClientRect().top, document.querySelector('header').getBoundingClientRect().bottom]);
      must(top >= header && top < viewport.height, `the first lens of page 2 stands at ${Math.round(top)}, the header ends at ${Math.round(header)}`);
      await page.evaluate(() => { window.frames = []; history.back(); });
      await page.waitForFunction(() => !location.search);
      // A busy machine draws page 1 later than any fixed time (521 to 748 ms, 10 of 158 rounds); every frame is still looked at below.
      await page.waitForFunction((first) => window.frames.some((frame) => frame.first === first), left.first);
      await wait(STANDS);
      const back = await page.evaluate(() => ({ frames: window.frames, rose: window.rose().rose }));
      const stood = back.frames.filter(({ first }) => first === left.first);
      must(stood.length > 0 && stood.every(({ y }) => Math.abs(y - left.y) <= 1), `Back to page 1 stands at ${stood.map(({ y }) => y).join(', ')}, not at ${left.y}`);
      must(back.rose === rose && back.frames.every(({ dim }) => dim === '1'), `${back.rose - rose} cards rise after Back, or the list dims`);
    }
  } catch (error) {
    faults.push(await stuck(context, error));
  }
  await context.close();
  return faults;
}

const contextOf = async (browser, viewport, options, member) => {
  const context = await browser.newContext({ viewport, isMobile: viewport.width < 1024, hasTouch: viewport.width < 1024, locale: 'vi-VN', ...options });
  await context.addInitScript(noteRises);
  // For `stuck`: the page's own requests to Next, as they go out, end and fail.
  context.requests = [];
  const start = Date.now();
  for (const [event, mark] of [['request', '>'], ['requestfinished', '<'], ['requestfailed', 'x']]) context.on(event, (request) => {
    const { pathname, search, searchParams } = new URL(request.url());
    searchParams.delete('_rsc');
    if (search.includes('_rsc')) context.requests.push(`${Date.now() - start} ${mark} ${pathname}${searchParams.size ? `?${searchParams}` : ''}${request.headers()['next-router-prefetch'] ? ' ahead' : ''}`);
  });
  if (member) await context.addCookies(member);
  return context;
};

/** In the page: React has taken the cards over (or the parts, on a page without cards), so a rise would begin now and a tap is heard. */
const isAwake = () => Object.keys(document.querySelector('[data-arrive="each"] > *') ?? document.querySelector('[data-arrive="true"]') ?? {}).some((key) => key.startsWith('__reactFiber'));

/** The seeded member's cookies. */
async function signIn(base) {
  const answer = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(MEMBER) });
  if (!answer.ok) throw new Error(`sign-in answered ${answer.status}`);
  return answer.headers.getSetCookie().map((line) => {
    const [name, value] = line.split(';')[0].split(/=(.*)/);
    return { name, value, url: base };
  });
}

/** Opens the phone's menu, once the site knows the member: before that the button does nothing or asks to sign in. */
async function openMenu(page) {
  await page.waitForFunction(() => performance.getEntriesByType('resource').some(({ name, responseEnd }) => name.endsWith('/api/auth/session') && responseEnd > 0));
  await page.locator(ACCOUNT_BUTTON).click();
}

/**
 * The Account Menu opened outside the account: its account pages are not read ahead, as that would draw the account's layout, whose
 * loyalty read spends the member's tier-up notice unseen (#593).
 */
async function menuFaults(browser, base, viewport, member) {
  const context = await contextOf(browser, viewport, {}, member);
  try {
    const page = await context.newPage();
    const readAhead = [];
    page.on('request', (request) => { if (request.headers()['next-router-prefetch']) readAhead.push(new URL(request.url()).pathname); });
    await page.goto(`${base}/vi/products`);
    // The tier card's link stands in the same menu and comes after the rows: once it is read ahead, they would have been.
    const isCardRead = page.waitForRequest((request) => new URL(request.url()).pathname === '/vi/loyalty' && !!request.headers()['next-router-prefetch'], { timeout: 20000 });
    // It is awaited below: should the menu fail first, its own failure must not end the whole check.
    isCardRead.catch(() => {});
    await openMenu(page);
    await page.locator('[role="dialog"] a[href="/vi/account/orders"]').waitFor();
    await isCardRead;
    await wait(STANDS);
    const account = readAhead.filter((path) => path.startsWith('/vi/account'));
    return account.length ? [`${account.length} reads ahead of account pages (${account[0]})`] : [];
  } catch (error) {
    return [await stuck(context, error)];
  } finally {
    await context.close();
  }
}

/**
 * "Thêm ngay" in the phone's Account Menu opens the account form as the page arrives: its bar stands on the screen's bottom from its first
 * frame. A part that rises would carry a fixed bar in it along (#590).
 */
async function barFaults(browser, base, member) {
  const context = await contextOf(browser, SIZES[0], {}, member);
  try {
    const page = await context.newPage();
    // The menu offers it to a member without a birthday, which the seeded one has.
    await page.route('**/api/auth/session', async (route) => {
      const response = await route.fetch(), answer = await response.json();
      await route.fulfill({ response, json: JSON.parse(JSON.stringify(answer, (key, value) => (key === 'dob' ? undefined : value))) });
    });
    await page.goto(`${base}/vi/products`);
    await openMenu(page);
    await page.locator('[role="dialog"] a[href$="edit=birthday"]').waitFor();
    const { bars, rose } = await page.evaluate(() => new Promise((done) => {
      const bars = new Set(), start = performance.now();
      let seenAt;
      const look = () => {
        const now = performance.now(), bar = document.querySelector('main form [data-sticky-bar]');
        if (bar) { seenAt ??= now; bars.add(Math.round(innerHeight - bar.getBoundingClientRect().bottom)); }
        if (now - (seenAt ?? start + 14000) < 1000 || (window.noteRise() && now - start < 20000)) return requestAnimationFrame(look);
        done({ bars: [...bars], rose: window.rose().rose });
      };
      document.querySelector('[role="dialog"] a[href$="edit=birthday"]').click();
      look();
    }));
    return [
      ...rose ? [] : ['nothing rises'],
      ...bars.join() === '0' ? [] : [`the form's bar stands ${bars.slice(0, 4).join(', then ') || 'nowhere'}${bars.length > 4 ? ` ... ${bars.at(-1)}` : ''} px above the screen's bottom, not on it from its first frame`],
    ];
  } catch (error) {
    return [await stuck(context, error)];
  } finally {
    await context.close();
  }
}

/** The page a link leads to, opened as a visit's first page: it stands there from its first frame. */
async function firstPageFaults(browser, base, viewport, move, member) {
  const context = await contextOf(browser, viewport, {}, move.isMember && member);
  try {
    const page = await context.newPage();
    await page.goto(base + move.to);
    await page.waitForFunction(isAwake, null, { timeout: 20000 });
    await wait(STANDS);
    const { rose, groups, pictures, seenWaiting } = await page.evaluate(() => window.rose());
    return [...groups.some(({ name, inView }) => risingOn(viewport, move).includes(name) && inView === 0) ? ['nothing in the first view is marked to rise'] : [], ...rose ? [`${rose} parts rise on a first page`] : [], ...pictures ? [`${pictures} pictures in the first view of a first page wait for the script`] : [], ...seenWaiting ? [`${seenWaiting} pictures are seen while they wait`] : []];
  } catch (error) {
    return [await stuck(context, error)];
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
    return [await stuck(context, error)];
  } finally {
    await context.close();
  }
}

/** One tap and the way back. `isAhead`: the tap comes while the browser is still reading the link ahead, and a second one on the outline. `isStill`: under reduced motion. `down`: how far down the page stands at the tap, instead of with the link in the middle. */
async function faultsOf(browser, base, viewport, move, member, { isAhead = false, isStill = false, down }) {
  const context = await contextOf(browser, viewport, { reducedMotion: isStill ? 'reduce' : 'no-preference' }, move.isMember && member);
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
    // Awaited below, as in `menuFaults`.
    if (isTakenOver) isTakenOver.catch(() => {});
    await page.goto(base + move.from);
    if (move.isInPhoneMenu && viewport.width < 1024) await openMenu(page);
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
    // Not before the page has been told once where the link is. Told "off the screen" and "on it" at once, Next takes the older one for the
    // last word and never reads the link ahead (9 times in 281 Chromium rounds). An added link is read ahead without being looked at.
    await link.evaluate((element) => { element.dataset.tap = ''; });
    if (!move.isUnlinked) await page.waitForFunction((element) => window.reported.has(element), await link.elementHandle());
    await link.evaluate((element) => { element.scrollIntoView({ block: 'center', behavior: 'instant' }); element.dataset.tap = ''; });
    if (!await Promise.race([isAhead ? isHeld.then(() => true) : isRead, wait(10000)])) throw new Error('the link was not read ahead');
    if (!isAhead) await wait(STANDS);
    // The page tapped on has shown its own loading screen to the end: `watch` would take it for the next page's, and the change of page for a shift.
    await page.waitForFunction(() => !document.querySelector('main [data-slot="skeleton"]'));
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
    if (move.isGrowing) must(isStill ? there.grew.length === 0 : there.grew[0] === 'outline', `the card's picture grows with ${there.grew.join(', then ') || 'nothing'}, not ${isStill ? 'at all under reduced motion' : 'with the outline'}`);
    if (move.isGrowing && viewport.width < 1024) must(there.bars.join() === '0', `the buy bar stands ${there.bars.join(', then ') || 'nowhere'} px above the screen's bottom, not on it from its first frame`);
    if (!move.needsNoFade && risingOn(viewport, move).length > 0) must(move.isSeen ? there.pictures === 0 : there.pictures > 0, move.isSeen ? `${there.pictures} pictures that were on screen before fade in again` : 'no picture in the first view fades in');
    must(there.seenWaiting === 0, `${there.seenWaiting} pictures are seen while they wait, and fade out before they fade in`);
    if (isStill) must(there.rose === 0, `${there.rose} parts rise under reduced motion`);
    else {
      there.groups.filter(({ name }) => risingOn(viewport, move).includes(name)).forEach(({ name, inView, wrong, delays }) => {
        must(inView > 0 && wrong.length === 0, `${name}: ${inView} in the first view, ${wrong.length} that rose outside it or stood still in it${wrongPlaces(wrong)}`);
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
    faults.push(await stuck(context, error));
  }
  await context.close();
  return faults;
}

const site = process.argv[2] ? { base: process.argv[2] } : await startSite(process.env.PORT ?? '3932');
const failures = [], rounds = { chromium: 0, webkit: 0 };
const until = Date.now() + Number(process.env.MINUTES ?? 0) * 60000;
let visits = 0;
/** Printed at once: a run that is cut off has still told what it found. */
const note = (where, faults) => faults.forEach((fault) => {
  failures.push(fault);
  console.log(`${where}: ${fault}`);
});
try {
  const member = await signIn(site.base);
  await Promise.all(['chromium', 'webkit'].map(async (name) => {
    const browser = await playwright[name].launch();
    do {
      rounds[name]++;
      await Promise.all(SIZES.map(async (viewport) => {
        visits++;
        note(`Search to Search, ${name}, ${viewport.width}`, await searchFaults(browser, site.base, viewport));
      }));
      const checkAt = async (move, viewport) => {
        const checks = {
          'opened first': () => firstPageFaults(browser, site.base, viewport, move, member),
          'tapped once read ahead': () => faultsOf(browser, site.base, viewport, move, member, {}),
          'tapped during the read-ahead and again on the outline': () => faultsOf(browser, site.base, viewport, move, member, { isAhead: true }),
          // So little that the new page's title, above its loading screen, is still in sight: Next would leave it cut off (#607).
          'tapped from a little way down': () => faultsOf(browser, site.base, viewport, move, member, { down: 150 }),
          'tapped under reduced motion': () => faultsOf(browser, site.base, viewport, move, member, { isStill: true }),
        };
        const ways = Object.entries(checks).filter(([how]) => !move.isBrief || ['opened first', 'tapped from a little way down'].includes(how));
        await Promise.all(ways.map(async ([how, check]) => {
          visits++;
          note(`${move.name}, ${name}, ${viewport.width}, ${how}`, await check());
        }));
      };
      // A brief move at both widths at once: four pages a browser, fewer than a whole move opens at one width.
      for (const move of MOVES) {
        const sizes = move.isPhoneOnly ? [SIZES[0]] : SIZES;
        if (move.isBrief) await Promise.all(sizes.map((viewport) => checkAt(move, viewport)));
        else for (const viewport of sizes) await checkAt(move, viewport);
      }
      for (const viewport of SIZES) {
        const visit = async (change, how, options) => {
          visits++;
          note(`${change.on ?? 'Listing'} to ${change.name}, ${name}, ${viewport.width}${how}`, await changeFaults(browser, site.base, viewport, change, member, options));
        };
        // The Listing's and Search's, then the rest: ten pages at once are too many for a browser.
        const isLater = ({ on }) => /account|articles/.test(on);
        await Promise.all([...CHANGES.filter((change) => !isLater(change)).map((change) => visit(change, '')), visit(CHANGES[0], ', under reduced motion', { isStill: true })]);
        await Promise.all(CHANGES.filter((change) => isLater(change) && (!change.isPhoneOnly || viewport.width < 1024)).map((change) => visit(change, '')));
      }
      await Promise.all(SIZES.map(async (viewport) => note(`Account Menu on Products Home, ${name}, ${viewport.width}`, await menuFaults(browser, site.base, viewport, member))));
      note(`Account Menu to the account form, ${name}, 375`, await barFaults(browser, site.base, member));
    } while (Date.now() < until);
    await browser.close();
  }));
} finally {
  site.server?.kill();
  if (process.env.MINUTES) console.log(`${rounds.chromium} rounds in Chromium, ${rounds.webkit} in WebKit, ${failures.length} faults in ${visits} visits`);
}
if (!failures.length) console.log(`${visits} visits: the outline, then the page, its first view rising, its pictures fading in or growing, and Back to the same place; a list changed in place dims, then its cards rise`);
process.exitCode = failures.length ? 1 : 0;
