// Opens every page of a built app (`npm run build` first) in Chromium, WebKit and Firefox and writes what is broken to
// `sweep/findings.md` (spec #526). Started by hand: `.github/workflows/sweep.yml`, or here `node scripts/sweep-pages.mjs [browser...]`.
// It compares no picture. The journeys press Vietnamese words: one that is reworded fails here by name.
// Of the layout it sees sideways scroll only. What a box hides (`overflow: clip`, a carousel) does not scroll the page, so a
// green run does not say that nothing is cut off: at 1024 the featured lens lost 288 of its photo's 440px and passed (#555).
import { mkdirSync, writeFileSync } from 'node:fs';
import * as playwright from 'playwright';
import { LOCALES, MEMBER, pages, startSite, titleFault } from './site-pages.mjs';

const WIDTHS = [375, 1024, 1440];
const AT_ONCE = 4;
const BROWSERS = process.argv.length > 2 ? process.argv.slice(2) : ['chromium', 'webkit', 'firefox'];
const size = (width) => ({ width, height: width < 1024 ? 812 : 900 });

/** What is broken, once, with every place it was seen: a fault of the footer is one finding, not one per page. */
const findings = new Map();
function report(what, seen) {
  if (!findings.has(what)) findings.set(what, { page: new Set(), width: new Set(), browser: new Set(), language: new Set(), visitor: new Set() });
  for (const [key, value] of Object.entries(seen)) findings.get(what)[key].add(value);
}
/** Links that leave the site: listed for a person to press, never requested from here. */
const outside = new Set();
const firstLine = (error) => String(error.message ?? error).split('\n')[0];

/** Every fault of one page, as a visitor of `context` meets it. `answers` remembers each link's answer. */
async function faultsOf(context, width, address, { base, expected, answers }) {
  const page = await context.newPage();
  const faults = [];
  // A file answered with an error is reported below, in every browser; one that gets no answer only here.
  page.on('console', (message) => message.type() === 'error' && !message.text().startsWith('Failed to load resource: the server responded') && faults.push(`console: ${message.text().slice(0, 300)}`));
  page.on('pageerror', (error) => faults.push(`page error: ${firstLine(error)}`));
  page.on('response', (response) => response.status() >= 400 && response.request().resourceType() !== 'document' && faults.push(`${response.status()} from ${response.url().replace(base, '')}`));
  try {
    await page.setViewportSize(size(width));
    const response = await page.goto(base + address);
    // 304: Firefox asks again for a page it has kept.
    if (response.status() !== expected && response.status() !== 304) faults.push(`answered ${response.status()}, not ${expected}`);
    // A page that keeps loading (a video) is judged as it is after 5 seconds.
    await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});

    const broken = await page.evaluate(() => Promise.all([...document.images].map(async (image) => {
      image.loading = 'eager';
      const loaded = await Promise.race([image.decode().then(() => true, () => false), new Promise((resolve) => setTimeout(resolve, 15000, false))]);
      return !loaded && (image.currentSrc || image.outerHTML.slice(0, 200));
    })));
    for (const source of broken.filter(Boolean)) faults.push(`picture not loaded: ${source.replace(base, '')}`);

    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 0) faults.push(`scrolls sideways by ${over}px`);

    // A visitor sent on to Home gets Home's title.
    const title = titleFault(await page.title(), /^\/\w\w\/home$/.test(new URL(page.url()).pathname));
    if (title) faults.push(title);

    const links = await page.$$eval('a[href]', (all) => all.map((link) => link.href.split('#')[0]));
    for (const link of new Set(links.filter((href) => href.startsWith(base)))) {
      if (!answers.has(link)) answers.set(link, context.request.get(link).then((answer) => answer.status(), firstLine));
      const answer = await answers.get(link);
      if (answer !== 200) faults.push(`link to ${link.replace(base, '')} answers ${answer}`);
    }
    for (const link of links.filter((href) => /^https?:/.test(href) && !href.startsWith(base))) outside.add(link);
  } catch (error) {
    faults.push(`not checked to the end: ${firstLine(error)}`);
  }
  await page.close();
  return [...new Set(faults)];
}

/** A page with one of each fault: a check that misses one sees nothing, and its green run would mean nothing. */
async function checkTheCheck(context, base) {
  const address = '/self-check';
  await context.route(base + address, (route) => route.fulfill({
    contentType: 'text/html',
    body: '<title>Vivimoon</title><img src="/missing.png"><a href="/vi/no-such-page">x</a><div style="width:3000px">x</div><script>console.error("told");setTimeout(() => { throw new Error("thrown") })</script>',
  }));
  const faults = await faultsOf(context, 375, address, { base, expected: 200, answers: new Map() });
  for (const sign of ['console: told', 'thrown', '404 from /missing.png', 'picture not loaded: /missing.png', 'scrolls sideways', 'the title is', 'link to /vi/no-such-page answers 404']) {
    if (!faults.some((fault) => fault.includes(sign))) throw new Error(`the sweep does not see "${sign}" on a page that has it, only:\n${faults.join('\n')}`);
  }
}

/** Chooses both eyes' powers on a product page, which opens with none chosen. */
async function choosePowers(page) {
  const eyes = page.getByRole('group', { name: /^Độ cận mắt/ });
  for (const eye of [0, 1]) await eyes.nth(eye).getByRole('button', { name: '1.0', exact: true }).click();
}

/** The state of a signed-in member with a lens in the cart, so that cart and checkout are seen filled too. */
async function memberState(browser, base) {
  const context = await browser.newContext();
  const login = await context.request.post(`${base}/api/auth/login`, { data: MEMBER });
  if (!login.ok()) throw new Error(`sign-in answered ${login.status()}`);
  const page = await context.newPage();
  await page.goto(`${base}/vi/product/aqua-daily-clear`);
  await choosePowers(page);
  await page.getByRole('button', { name: 'Thêm vào giỏ', exact: true }).first().click();
  await page.waitForFunction(() => localStorage.getItem('vivimoon-cart')?.includes('aqua-daily'));
  const state = await context.storageState();
  await context.close();
  // WebKit keeps no `Secure` cookie on http, not even for localhost.
  return { ...state, cookies: state.cookies.map((cookie) => ({ ...cookie, secure: false })) };
}

async function everyPage(browser, name, base) {
  const visitors = { 'signed out': undefined, member: await memberState(browser, base) };
  const jobs = [];
  for (const [visitor, storageState] of Object.entries(visitors)) {
    const context = await browser.newContext({ storageState });
    const answers = new Map();
    if (!storageState) await checkTheCheck(context, base);
    for (const { route, addresses } of pages) for (const address of addresses) for (const language of LOCALES) for (const width of WIDTHS) {
      jobs.push(async () => {
        const faults = await faultsOf(context, width, `/${language}${address}`, { base, expected: route === '/[...rest]' ? 404 : 200, answers });
        for (const fault of faults) report(fault, { page: address, width, browser: name, language, visitor });
      });
    }
  }
  const count = jobs.length;
  await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (jobs.length) await jobs.shift()(); }));
  return count;
}

const words = (page) => page.locator('main').innerText();
/** Waits until the page at `path` shows its own words in place of `before` and the page change is over. */
async function arrives(page, path, before) {
  await page.waitForURL(path);
  await page.waitForFunction((old) => {
    const main = document.querySelector('main');
    return main?.innerText.trim() && main.innerText !== old && main.firstElementChild.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !document.documentElement.matches(':active-view-transition');
  }, before);
}

const must = (isTrue, what) => { if (!isTrue) throw new Error(what); };

/** C1: three pages one after the other, then a filter of the product list. */
async function browse(browser, width, base) {
  const context = await browser.newContext({ viewport: size(width) });
  const page = await context.newPage();
  try {
    await page.goto(`${base}/vi/home`);
    for (const [link, path] of [['/vi/products', '**/vi/products'], ['/vi/collection/all-lenses', '**/vi/collection/all-lenses*'], ['/vi/product/', '**/vi/product/*']]) {
      const before = await words(page);
      await page.locator(`main a[href^="${link}"]:visible`).first().click();
      await arrives(page, path, before);
    }

    await page.goto(`${base}/vi/collection/all-lenses`);
    const products = () => page.$$eval('main a[href*="/product/"]', (links) => new Set(links.map((link) => link.pathname)).size);
    const all = await products();
    const openSheet = () => page.getByRole('button', { name: 'Bộ lọc', exact: true }).click();
    if (width < 1024) await openSheet();
    const group = page.getByRole('button', { name: 'Màu sắc', exact: true, expanded: true });
    await group.click();
    const option = page.getByRole('checkbox', { name: 'Dự tiệc' });
    await option.scrollIntoViewIfNeeded();
    /** Whether the column is scrolled, where the option is on screen, and each group's open or closed state. */
    const column = () => option.evaluate((element) => {
      let box = element;
      while (box.scrollHeight <= box.clientHeight || !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
      return JSON.stringify([box.scrollTop > 0, Math.round(element.getBoundingClientRect().top), [...box.querySelectorAll('[data-slot=accordion-trigger]')].map((trigger) => trigger.ariaExpanded)]);
    });
    await page.waitForTimeout(500);
    const before = await column();
    must(before.includes('false') && before.startsWith('[true'), `the filters were not closed and scrolled before the pick: ${before}`);
    await option.click();
    if (width >= 1024) await page.waitForURL(/occasion=party/);
    await page.waitForTimeout(500);
    must(await option.isChecked(), 'the picked option does not show picked');
    const after = await column();
    must(after === before, `the pick moved the filters: ${before}, then ${after}`);
    if (width < 1024) {
      await page.getByRole('button', { name: 'Áp dụng', exact: true }).click();
      await page.waitForURL(/occasion=party/);
      await page.waitForTimeout(500);
    }
    const left = await products();
    must(left > 0 && left < all, `the list does not narrow: ${all} products, then ${left}`);
    if (width < 1024) {
      await openSheet();
      must(await option.isChecked(), 'the applied option does not show picked when the filters open again');
    }
  } finally {
    await context.close();
  }
}

/** The five journeys on a slow phone (Lighthouse's "slow 4G" and a processor 4 times slower): how long each step takes. */
async function slowJourneys(browser, base) {
  const rows = [];
  async function journey(name, steps) {
    const context = await browser.newContext({ viewport: size(375) });
    const page = await context.newPage();
    const devtools = await context.newCDPSession(page);
    await devtools.send('Network.enable');
    await devtools.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
    await devtools.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    /** From the press until `shown` is on screen, then until the pictures on screen and the page's scripts are there: before those a press does nothing. */
    let at = '';
    const step = async (what, press, shown) => {
      at = what;
      const start = Date.now();
      await press();
      await shown.first().waitFor();
      const seen = Date.now() - start;
      await page.waitForFunction(() => [...document.images].every((image) => {
        const box = image.getBoundingClientRect();
        return image.complete || !box.width || box.bottom < 0 || box.top > innerHeight || box.right < 0 || box.left > innerWidth;
      }));
      await page.waitForLoadState();
      rows.push(`| ${name} | ${what} | ${(seen / 1000).toFixed(1)} | ${((Date.now() - start) / 1000).toFixed(1)} |`);
    };
    try {
      await steps(page, step);
    } catch (error) {
      report(`journey stopped: ${name}, at "${at}": ${firstLine(error)}`, { width: 375, browser: 'chromium', language: 'vi' });
    }
    await context.close();
  }
  const open = (page, address) => () => page.goto(`${base}/vi${address}`, { waitUntil: 'commit' });
  const heading = (page, name) => page.getByRole('heading', { level: 1, name });
  const press = (page, role, name) => () => page.getByRole(role, { name, exact: typeof name === 'string' }).first().click();
  const link = (page, start) => () => page.locator(`main a[href^="/vi${start}"]:visible`).first().click();

  await journey('Home to a product', async (page, step) => {
    await step('Home', open(page, '/home'), page.locator('main a[href="/vi/products"]'));
    await step('Products Home', link(page, '/products'), page.locator('main a[href^="/vi/product/"]:visible'));
    await step('the product', link(page, '/product/'), page.getByRole('button', { name: 'Mua theo đôi' }));
  });
  await journey('A search', async (page, step) => {
    await step('Products Home', open(page, '/products'), page.getByRole('button', { name: 'Tìm kiếm...' }));
    await step('the search panel', press(page, 'button', 'Tìm kiếm...'), page.getByRole('searchbox'));
    await step('the results', async () => { await page.getByRole('searchbox').fill('gray'); await page.keyboard.press('Enter'); await page.waitForURL('**/search?q=gray*', { waitUntil: 'commit' }); }, page.locator('main a[href^="/vi/product/"]:visible'));
    await page.waitForFunction(() => document.title); // It lands a moment after the results.
    must((await page.title()).includes('“gray”'), `the tab names another search: ${await page.title()}`); // #563
  });
  await journey('Cart to order success', async (page, step) => {
    await step('the product', open(page, '/product/aqua-daily-clear'), page.getByRole('button', { name: 'Thêm vào giỏ', exact: true }));
    await choosePowers(page);
    await step('in the cart', press(page, 'button', 'Thêm vào giỏ'), page.locator('header a[href="/vi/cart"]', { hasText: '1' }));
    await step('the cart', press(page, 'link', /^Giỏ hàng/), page.getByRole('checkbox', { name: /^Chọn Aqua/ }));
    await step('checkout', press(page, 'link', 'Đặt hàng'), page.locator('#recipient'));
    for (const [field, words] of Object.entries({ recipient: 'Khách thử', phone: '0900000000', loyaltyPhone: '0900000000', line1: '1 Lê Lợi' })) await page.locator(`#${field}`).fill(words);
    for (const field of ['province', 'ward']) {
      await page.locator(`#${field}`).click();
      await page.getByRole('option').first().click();
    }
    await press(page, 'radio', 'Thường (2-3 ngày)')();
    await press(page, 'radio', 'Quét QR thanh toán')();
    await step('the QR page', press(page, 'button', 'Thanh toán'), page.getByRole('button', { name: 'Chuyển khoản thành công' }));
    await step('order success', async () => { await press(page, 'button', 'Chuyển khoản thành công')(); await page.waitForURL('**/checkout/success*', { waitUntil: 'commit' }); }, page.locator('h1'));
  });
  await journey('Sign-in to an order', async (page, step) => {
    await step('the sign-in pop-up', open(page, '/account/orders'), page.getByRole('textbox', { name: 'Số điện thoại' }));
    await page.getByRole('textbox', { name: 'Số điện thoại' }).fill(MEMBER.identifier);
    await page.getByRole('textbox', { name: 'Mật khẩu' }).fill(MEMBER.password);
    await step('the orders', () => page.getByRole('dialog').getByRole('button', { name: 'Đăng nhập', exact: true }).click(), page.locator('main a[href^="/vi/account/orders/"]:visible'));
    await step('the order', link(page, '/account/orders/'), heading(page, /VVM-|Chi tiết/));
  });
  await journey('Knowledge to a Makeup Look', async (page, step) => {
    await step('Knowledge', open(page, '/articles'), page.getByRole('button', { name: /^Phát video/ }));
    await step('the Look plays', async () => {
      await press(page, 'button', /^Phát video/)();
      await page.waitForFunction(() => [...document.querySelectorAll('video')].some((video) => video.currentTime > 0));
    }, page.locator('video'));
  });
  return rows;
}

const { base, server } = await startSite(process.env.PORT ?? '3932');
const counts = [];
let timings = [];
try {
  for (const name of BROWSERS) {
    const start = Date.now();
    const browser = await playwright[name].launch();
    // A browser that stops is a finding: what the others found is still written.
    try {
      const count = await everyPage(browser, name, base);
      for (const width of [1440, 375]) {
        await browse(browser, width, base).catch((error) => report(`journey stopped: three pages, then a filter: ${firstLine(error)}`, { width, browser: name, language: 'vi' }));
      }
      if (name === 'chromium') timings = await slowJourneys(browser, base);
      counts.push(`${name} ${browser.version()}: ${count} page views in ${Math.round((Date.now() - start) / 1000)} s`);
    } catch (error) {
      report(`the pass stopped: ${firstLine(error)}`, { browser: name });
      counts.push(`${name}: stopped before the end`);
    }
    await browser.close();
    console.log(counts.at(-1));
  }
} finally {
  server.kill();
}

const cell = (values) => [...values].join(', ').replaceAll('|', '\\|');
const lines = [
  '# Machine pass', '', ...counts.map((line) => `- ${line}`), `- Links that leave the site, not requested: ${[...outside].join(', ') || 'none'}`, '',
  `## Findings: ${findings.size}`, '', '| What | Pages | Width | Browser | Language | Visitor |', '|---|---|---|---|---|---|',
  ...[...findings].map(([what, seen]) => `| ${cell([what.replaceAll('\n', ' ')])} | ${seen.page.size > 8 ? `${seen.page.size} pages, such as ${[...seen.page][0]}` : cell(seen.page)} | ${cell(seen.width)} | ${cell(seen.browser)} | ${cell(seen.language)} | ${cell(seen.visitor)} |`),
  '', '## Slow phone, in seconds', '', '| Journey | Step | On screen | Pictures and scripts too |', '|---|---|---|---|', ...timings, '',
];
mkdirSync('sweep', { recursive: true });
writeFileSync('sweep/findings.md', lines.join('\n'));
console.log(`${findings.size} findings in sweep/findings.md`);
process.exitCode = findings.size ? 1 : 0;
