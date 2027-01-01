// Interrupts a shopper of the built app (`npm run build` first): a reload, a second tab, another member, an answer that comes late, a second tap.
// Each step is a bug the test sweep of 28 Dec 2026 found (`B1` to `B21`) or an issue's, by its number, and looks at where things end up. It holds answers back on purpose
// (or taps the moment the page asks for its picture) and never waits a fixed time. `node scripts/interrupted-pages.mjs [address]` checks a site that already runs.
// `MINUTES=15` repeats it that long, which is how a change to it is proven (`tap-repeat.yml`, docs/agents/checks.md).
// `ONLY='#623'` keeps the steps with that in their name.
import * as playwright from 'playwright';
import { MEMBER, signIn, startSite } from './site-pages.mjs';

const PHONE = { width: 375, height: 812 }, LAPTOP = { width: 1440, height: 900 };
/** Each browser hearts lenses as a member of its own: both ask the same server at once. */
const ENGINES = { chromium: { viewport: LAPTOP, phone: '0987654321' }, webkit: { viewport: PHONE, phone: '0901234567' } };
/** How long a state that must come may take. Only a fault waits this long. */
const GIVE_UP = 15000;

const eyes = { sameBothEyes: false, left: { sph: -1 }, right: { sph: -1 } };
const SANDKISS = { lineKey: 'sandkiss', productId: 'p-sandkiss', variantId: 'p-sandkiss-gray', name: 'Sandkiss', sku: 'SDK-GR', unitPrice: 95000, currency: 'VND', quantity: 1, purchaseUnit: 'pair', rx: eyes };
const ORDER = {
  lines: [{ lineKey: 'sandkiss', variantId: SANDKISS.variantId, purchaseUnit: 'pair', rx: eyes, quantity: 1 }],
  address: { recipient: 'Nguyễn Thị Thử', phone: '0987654321', line1: '12 Phố Huế', ward: 'Phường Ba Đình', province: 'Hà Nội' },
  loyaltyPhone: '0987654321', shippingOptionId: 'standard', paymentMethod: 'qr',
};
const LIST = '/vi/collection/all-lenses';

/** Asks until `test` answers something true, and gives it back; a page on its way to the next one answers nothing. */
async function until(what, test) {
  for (const end = Date.now() + GIVE_UP; Date.now() < end; await new Promise((resolve) => setTimeout(resolve, 50))) {
    const found = await test().catch(() => false);
    if (found) return found;
  }
  throw new Error(`never came: ${what}`);
}
const shown = (locator) => locator.locator('visible=true').first();
const isShown = (locator) => shown(locator).isVisible();

/** Taps once the tap is heard: React has the element, and nothing it stands in still moves (a sheet that slides up). */
async function tap(locator, what) {
  await until(`${what}, awake`, () => shown(locator).evaluate((element) => {
    for (let around = element; around; around = around.parentElement) if (around.getAnimations().some((animation) => animation.playState === 'running')) return false;
    return Object.keys(element).some((key) => key.startsWith('__reactFiber'));
  }, undefined, { timeout: 1000 }));
  await shown(locator).click({ timeout: GIVE_UP });
}

/** Holds back the answers `isHeld` picks: the server has given them, the page gets them at `letGo`. */
async function hold(page, isHeld) {
  let open;
  const gate = new Promise((resolve) => { open = resolve; });
  const passed = [], held = { count: 0 };
  await page.route((url) => isHeld(url), (route) => {
    const pass = (async () => {
      // Read ahead: not what the shopper waits for.
      if (route.request().method() !== 'GET' || route.request().headers()['next-router-prefetch']) return route.continue();
      const response = await route.fetch();
      held.count++;
      await gate;
      await route.fulfill({ response });
    })().catch(() => {}); // The page gave the request up.
    passed.push(pass);
    return pass;
  });
  held.letGo = async () => { open(); await Promise.all(passed); };
  return held;
}
/** Once the page has worked through the answers it has: one asked for after them is read, and two frames are drawn. */
const settled = (page) => page.evaluate(async () => {
  await (await fetch('/api/auth/session')).json();
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
});

/** Taps the second link in the gap after React has asked for the picture of the page and before it draws the next one. */
async function tapTwice(page, first, second) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await until('the second link', () => isShown(second));
  const aim = await second.getAttribute('href');
  await second.evaluate((link) => {
    window.isSameDocument = true;
    // From the first tap on: a page still arriving asks for a picture of its own.
    addEventListener('click', () => {
      const start = document.startViewTransition;
      document.startViewTransition = function (change) {
        document.startViewTransition = start;
        // Once React has let go, and still before the browser calls it back.
        queueMicrotask(() => { window.isTappedTwice = link.isConnected; if (link.isConnected) link.click(); });
        return start.call(this, change);
      };
    }, { capture: true, once: true });
  });
  await tap(first, 'the first link');
  await until('the second tap', () => page.evaluate(() => window.isTappedTwice || !window.isSameDocument));
  await until('the page of the second tap', async () => new URL(page.url()).pathname === aim && await isShown(page.locator('main h1')));
  await settled(page);
  if (errors.length) return `page error: ${errors.join(', ')}`;
  if (!await page.evaluate(() => window.isSameDocument)) return 'the browser loaded a whole new page';
  return new URL(page.url()).pathname !== aim && `the visit ended on ${page.url()}`;
}

const heartOf = (page, lens) => page.locator('main').getByRole('button', { name: `Thêm ${lens} vào yêu thích` });
const isRed = (page, lens) => shown(heartOf(page, lens)).evaluate((heart) => heart.ariaPressed === 'true', undefined, { timeout: 1000 });
/** The member's favourites are these lenses, whatever an earlier round left. */
async function setFavorites({ request }, base, ids) {
  const { data } = await (await request.get(`${base}/api/account/favorites`)).json();
  for (const { id } of data) if (!ids.includes(id)) await request.delete(`${base}/api/account/favorites/${id}`);
  for (const productId of ids) await request.post(`${base}/api/account/favorites`, { data: { productId } });
}
const cartLines = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('vivimoon-cart')).state.lines);
/** The product page, with both powers chosen. */
async function chooseLens(page, base, slug) {
  await page.goto(`${base}/vi/product/${slug}`);
  const powers = page.locator('main').getByRole('group', { name: /Độ cận/ });
  for (const eye of [0, 1]) await tap(powers.nth(eye).getByRole('button', { name: '1.0', exact: true }), `the power of eye ${eye + 1}`);
}

/** The first member's session ends on an open page; `act` finds that out, and the second member signs in over it. */
async function signInOver({ page, context, base }, path, act) {
  const main = page.locator('main'), dialog = page.getByRole('dialog');
  // The number tells the two apart: the name stands beside the page too, and the two have a street in common. The account writes it with spaces.
  const isOf = (phone) => isShown(main.getByText(new RegExp([...phone].join(' ?'))));
  // A page that has not yet learned who is signed in has no session to lose, and opens no pop-up.
  await Promise.all([page.waitForResponse(`${base}/api/auth/session`), page.goto(base + path)]);
  await until("the first member's page", () => isOf(MEMBER.identifier));
  await settled(page);
  await context.clearCookies({ name: 'vivimoon_session' });
  await act(main);
  await until('the sign-in pop-up', () => isShown(dialog.locator('#sign-in-phone')));
  await dialog.locator('#sign-in-phone').fill(ENGINES.chromium.phone);
  await dialog.locator('#sign-in-password').fill(MEMBER.password);
  await tap(dialog.locator('button[type=submit]'), 'the sign-in button');
  await until("the second member's own page", () => isOf(ENGINES.chromium.phone));
  return await isOf(MEMBER.identifier) && "the first member's details still stand there";
}

/** `member`: who is signed in, `own` for the browser's own. A step returns its fault, or throws the wait that never ended. */
const STEPS = [
  {
    name: 'B1, "Mua ngay" and a reload', cart: [SANDKISS],
    async run({ page, base }) {
      const main = page.locator('main');
      await chooseLens(page, base, 'savage-gray');
      await tap(main.getByRole('button', { name: 'Mua ngay' }), 'the button "Mua ngay"');
      await page.waitForURL(/\/checkout$/);
      await until('checkout with the lens', () => isShown(main.getByText('Savage Gray')));
      await page.reload();
      const lens = await until('checkout after the reload', async () => (await isShown(main.getByText('Savage Gray')) && 'Savage Gray') || (await isShown(main.getByText('Sandkiss')) && 'Sandkiss'));
      if (lens !== 'Savage Gray') return `checkout shows ${lens} from the cart`;
      // The lens is kept for this checkout only: from the cart, the shopper buys the cart.
      await page.goto(`${base}/vi/cart`);
      await tap(page.locator('[data-action-bar]').getByRole('link', { name: 'Đặt hàng' }), 'the button "Đặt hàng"');
      await page.waitForURL(/\/checkout$/);
      await until("checkout with the cart's lens", () => isShown(main.getByText('Sandkiss')));
      return await isShown(main.getByText('Savage Gray')) && 'checkout from the cart shows the "Mua ngay" lens';
    },
  },
  {
    name: 'B2, a second choice before the first list has arrived',
    async run({ page, base }) {
      await page.goto(base + LIST);
      const list = await hold(page, (url) => url.pathname === LIST && url.searchParams.has('_rsc'));
      for (const [eye, power] of [['Mắt trái', '2.0'], ['Mắt phải', '3.0']]) {
        await tap(page.getByRole('combobox', { name: eye }), `the power of "${eye}"`);
        await tap(page.getByRole('option', { name: power, exact: true }), `the power ${power}`);
        await until(`the request for the list with ${power}`, async () => list.count > (eye === 'Mắt trái' ? 0 : 1));
      }
      await list.letGo();
      const rx = await until('the list of the second choice', async () => {
        const chosen = new URL(page.url()).searchParams.get('rx');
        return chosen?.endsWith(',-3') && chosen;
      });
      return rx !== '-2,-3' && `the address holds the powers ${rx}`;
    },
  },
  // The pop-up's cookie is `Secure`, which WebKit does not keep over http: both in Chromium only.
  {
    name: 'B4, another member signs in over the address book', member: MEMBER.identifier, isChromiumOnly: true,
    run: (visit) => signInOver(visit, '/vi/account/addresses', (main) => tap(main.getByRole('button', { name: 'Đặt làm mặc định' }), 'the button "Đặt làm mặc định"')),
  },
  {
    name: 'B4, another member signs in over the account form', member: MEMBER.identifier, isChromiumOnly: true,
    run: (visit) => signInOver(visit, '/vi/account/profile', async (main) => {
      await tap(main.getByRole('button', { name: 'Chỉnh sửa' }), 'the button "Chỉnh sửa"');
      await main.locator('form input').first().fill('Tên của người trước');
      await tap(main.getByRole('button', { name: /^Lưu/ }), 'the button "Lưu"');
    }),
  },
  {
    // The second tab changes the cookie, and this one is told nothing.
    name: 'B4, another member signs in in a second tab, over a new address', member: MEMBER.identifier,
    async run({ page, context, base }) {
      const main = page.locator('main'), form = page.getByRole('dialog'), mark = 'Người của tab trước';
      await page.goto(`${base}/vi/account/addresses`);
      await tap(main.getByRole('button', { name: /^Thêm địa chỉ/ }), 'the button "Thêm địa chỉ"');
      for (const [id, text] of [['recipient', mark], ['phone', MEMBER.identifier], ['line1', '1 Lê Lợi']]) await form.locator(`#book-${id}`).fill(text);
      for (const [id, place] of [['province', 'Hồ Chí Minh'], ['ward', 'Bến Nghé']]) {
        await until(`the choice of ${id}`, () => form.locator(`#book-${id}`).isEnabled());
        await tap(form.locator(`#book-${id}`), `the ${id}`);
        await tap(page.getByRole('option', { name: place, exact: true }), `"${place}"`);
      }
      await context.addCookies(await signIn(base, ENGINES.chromium.phone));
      await tap(form.locator('button[type=submit]'), 'the save button');
      await until("the second member's own page, without the form", async () => !await form.isVisible() && await isShown(main.getByText(new RegExp([...ENGINES.chromium.phone].join(' ?')))));
      const { data } = await (await context.request.get(`${base}/api/account/addresses`)).json();
      return data.addresses.some(({ recipient }) => recipient === mark) && "the first member's new address was saved in the second member's account";
    },
  },
  {
    // Between the browser's write and React hearing of it, a drawing of the form puts the old value back. `hold` cannot aim at that gap:
    // what it lets go arrives in a task of its own, so the page itself holds the answer until the `input` event.
    name: '#658, the province list lands as a name is typed', member: MEMBER.identifier,
    async run({ page, base }) {
      const form = page.getByRole('dialog'), recipient = form.locator('#book-recipient');
      await page.addInitScript(() => {
        const { json } = Response.prototype;
        Response.prototype.json = async function () {
          const body = await json.call(this);
          if (!this.url.endsWith('/api/locations')) return body;
          window.isListHeld = true;
          await new Promise((resolve) => addEventListener('input', resolve, { capture: true, once: true }));
          return body;
        };
      });
      await page.goto(`${base}/vi/account/addresses`);
      await tap(page.locator('main').getByRole('button', { name: /^Thêm địa chỉ/ }), 'the button "Thêm địa chỉ"');
      await until('the province list, held back', () => page.evaluate(() => window.isListHeld));
      await recipient.fill('Mai');
      await until('the province list', () => form.locator('#book-province').isEnabled());
      const name = await recipient.inputValue();
      return name !== 'Mai' && `"Mai" was typed, and the field holds "${name}"`;
    },
  },
  {
    name: 'B5, a lens added in a second tab', cart: [SANDKISS],
    async run({ page, context, base }) {
      await page.goto(`${base}/vi/cart`);
      const more = page.locator('main').getByRole('button', { name: 'Tăng số lượng' });
      await until('the cart', () => isShown(more));
      // Heard after the page's own listener, which stands there by then.
      await page.evaluate(() => addEventListener('storage', () => { window.isTold = true; }));
      const second = await context.newPage();
      await chooseLens(second, base, 'savage-gray');
      await tap(second.locator('main').getByRole('button', { name: 'Thêm vào giỏ' }), 'the button "Thêm vào giỏ"');
      await until('the lens in the cart of the second tab', async () => (await cartLines(second)).length === 2);
      await until('word of it in the first tab', () => page.evaluate(() => window.isTold));
      await tap(more, 'the "+" in the first tab');
      const lines = await until('one more in the cart', async () => {
        const saved = await cartLines(page);
        return saved.some(({ quantity }) => quantity === 2) && saved;
      });
      return lines.length !== 2 && `the cart holds only ${lines.map(({ name }) => name).join(', ')}`;
    },
  },
  {
    name: 'B6, an order paid in a second tab',
    async run({ page, context, base }) {
      const placed = await (await context.request.post(`${base}/api/orders`, { data: ORDER })).json();
      if (!placed.ok) return `no order to pay: ${JSON.stringify(placed.error)}`;
      const second = await context.newPage();
      for (const tab of [page, second]) await tab.goto(`${base}/vi/checkout/qr/${placed.data.code}`);
      for (const [tab, which] of [[second, 'second'], [page, 'first']]) {
        await tap(tab.getByRole('button', { name: 'Chuyển khoản thành công' }), `the pay button in the ${which} tab`);
        const end = await until(`an answer in the ${which} tab`, async () => (tab.url().includes('/checkout/success') && 'success') || (await isShown(tab.locator('main [role=alert]')) && 'a refusal'));
        if (end !== 'success') return `the ${which} tab stays on the QR page with ${end}`;
      }
    },
  },
  {
    name: 'B9, checkout with an empty cart',
    async run({ page, base }) {
      await page.goto(`${base}/vi/checkout`);
      const end = await until('the cart or the pay button', async () => (page.url().endsWith('/vi/cart') && 'cart') || (await isShown(page.locator('[data-action-bar] button[type=submit]')) && 'pay'));
      return end !== 'cart' && 'the pay button stands there';
    },
  },
  {
    name: 'B13, a heart tapped before the favourites arrive', member: 'own', favorites: ['p-savage-gray'],
    async run({ page, base }) {
      const favorites = await hold(page, (url) => url.pathname === '/api/account/favorites');
      await page.goto(base + LIST);
      // One request for each heart: the tapped one's too must have been answered before the tap.
      await until('the favourites of every heart', async () => favorites.count > 0 && favorites.count === await page.locator('main').getByRole('button', { name: /vào yêu thích$/ }).count());
      await tap(heartOf(page, 'Sandkiss'), "Sandkiss's heart");
      await until('a red heart after the tap', () => isRed(page, 'Sandkiss'));
      await favorites.letGo();
      await until('the red heart of the lens saved before', () => isRed(page, 'Savage Gray'));
      await settled(page);
      return !await isRed(page, 'Sandkiss') && 'the tapped heart went back to empty';
    },
  },
  {
    name: 'B14, the hearts after signing out', member: 'own', favorites: ['p-sandkiss'],
    async run({ page, base }) {
      await page.goto(base + LIST);
      await until('the red heart', () => isRed(page, 'Sandkiss'));
      await tap(page.locator('header').getByRole('button', { name: 'Tài khoản của tôi' }), 'the account button');
      await tap(page.getByRole('dialog').getByText('Đăng xuất', { exact: true }), '"Đăng xuất" in the menu');
      await tap(page.getByRole('alertdialog').getByRole('button', { name: 'Đăng xuất' }), '"Đăng xuất" in the question');
      await until('an empty heart after signing out', async () => !await isRed(page, 'Sandkiss'));
    },
  },
  {
    name: 'B17, the last favourite taken out', member: 'own', favorites: ['p-sandkiss'],
    async run({ page, base }) {
      await page.goto(`${base}/vi/account/favorites`);
      await until('the red heart', () => isRed(page, 'Sandkiss'));
      await tap(heartOf(page, 'Sandkiss'), 'the heart');
      await until('the line that there are none', () => isShown(page.locator('main').getByText('Bạn chưa có sản phẩm yêu thích nào.')));
    },
  },
  {
    // The row only overflows, and so only moves, on a phone.
    name: 'B21, order tabs swiped before the scripts arrive', member: MEMBER.identifier, viewport: PHONE,
    async run({ page, base }) {
      const scripts = await hold(page, (url) => url.pathname.endsWith('.js'));
      await page.goto(`${base}/vi/account/orders`, { waitUntil: 'commit' });
      const row = shown(page.locator('[data-slot="tab-links"]'));
      const swiped = await until('a row of tabs to swipe', () => row.evaluate((nav) => {
        nav.scrollLeft = 100;
        // Less while the row is only partly there.
        return nav.scrollLeft === 100 && 100;
      }));
      await scripts.letGo();
      await until('the page, awake', () => page.evaluate(() => [...document.querySelectorAll('[data-slot="tab-links"], [data-arrive="each"] > *')]
        .filter((part) => part.checkVisibility()).every((part) => Object.keys(part).some((key) => key.startsWith('__reactFiber')))));
      await settled(page);
      const stands = await row.evaluate((nav) => nav.scrollLeft);
      return stands !== swiped && `the row was swiped to ${swiped} and stands at ${stands}`;
    },
  },
  {
    // While the browser takes its picture of the old page, React hears no tap at all (#623).
    name: '#623, a second row of the Account Menu tapped as the first page comes', member: MEMBER.identifier,
    async run({ page, base }) {
      const read = [];
      page.on('requestfinished', (request) => { if (!request.headers()['next-router-segment-prefetch']) read.push(new URL(request.url()).pathname); });
      await page.goto(`${base}/vi/account/profile`);
      // Before the site knows the member the button does nothing.
      await until('the answer who is signed in', async () => read.includes('/api/auth/session'));
      await settled(page);
      await tap(page.locator('header').getByRole('button', { name: 'Tài khoản của tôi' }), 'the account button');
      // A page not read ahead comes after the menu has gone, and its rows with it: nothing is left to tap twice.
      await until('the first page, read ahead', async () => read.includes('/vi/account/orders'));
      await settled(page);
      const row = (name) => page.getByRole('dialog').locator(`a[href="/vi/account/${name}"]`);
      return tapTwice(page, row('orders'), row('vouchers'));
    },
  },
  {
    // The second card leaves with the list, before anybody could tap it again.
    name: '#623, a second lens tapped as the first one opens',
    async run({ page, base }) {
      await page.goto(base + LIST);
      const lens = (slug) => page.locator(`main a[href="/vi/product/${slug}"]`).first();
      return tapTwice(page, lens('savage-gray'), lens('sandkiss'));
    },
  },
];

/** Where a page stood when a wait never ended. */
const standing = (page) => page.evaluate(() => `${location.pathname + location.search}, "${[...document.querySelectorAll('[role="dialog"], [role="alertdialog"], main')].map((part) => part.innerText.replace(/\s+/g, ' ').slice(0, 160)).join('" and "')}"`)
  .catch((error) => error.message.split('\n')[0]);

async function faultOf(step, browser, engine, base) {
  const viewport = step.viewport ?? ENGINES[engine].viewport, isMobile = viewport.width < 1024;
  // Seeded once, not at each load: a reload must find what the shopper left.
  const storageState = { cookies: [], origins: step.cart ? [{ origin: base, localStorage: [{ name: 'vivimoon-cart', value: JSON.stringify({ state: { lines: step.cart }, version: 0 }) }] }] : [] };
  const context = await browser.newContext({ viewport, isMobile, hasTouch: isMobile, locale: 'vi-VN', storageState });
  const page = await context.newPage();
  try {
    if (step.member) await context.addCookies(await signIn(base, step.member === 'own' ? ENGINES[engine].phone : step.member));
    if (step.favorites) await setFavorites(context, base, step.favorites);
    return await step.run({ page, context, base });
  } catch (error) {
    // Without the colours Playwright puts in.
    return `${error.message.replace(/\u001b\[\d+m/g, '').split('\n').slice(0, 4).join(' ')} | stood: ${(await Promise.all(context.pages().map(standing))).join(' | ')}`;
  } finally {
    await context.close();
  }
}

const only = process.env.ONLY ?? '';
const chosen = STEPS.filter(({ name }) => name.includes(only));
if (!chosen.length) throw new Error(`ONLY='${only}' is in the name of no step`);
const site = process.argv[2] ? { base: process.argv[2] } : await startSite(process.env.PORT ?? '3933');
const rounds = { chromium: 0, webkit: 0 };
const start = Date.now(), minutes = Number(process.env.MINUTES ?? 0);
let faults = 0, steps = 0;
try {
  // One step at a time in each browser: a page that has to share its machine loads slowly.
  await Promise.all(Object.keys(ENGINES).map(async (engine) => {
    const mine = chosen.filter((step) => !step.isChromiumOnly || engine === 'chromium');
    if (!mine.length) return;
    const browser = await playwright[engine].launch();
    do {
      rounds[engine]++;
      for (const step of mine) {
        steps++;
        const fault = await faultOf(step, browser, engine, site.base);
        if (!fault) continue;
        faults++;
        // Printed at once: a run that is cut off has still told what it found.
        console.log(`${step.name}, ${engine}: ${fault}`);
      }
    } while (Date.now() < start + minutes * 60000);
    await browser.close();
  }));
} finally {
  site.server?.kill();
  console.log(`${rounds.chromium} rounds in Chromium, ${rounds.webkit} in WebKit, ${faults} faults in ${steps} interrupted visits, ${Math.round((Date.now() - start) / 1000)} seconds`);
}
process.exitCode = faults ? 1 : 0;
