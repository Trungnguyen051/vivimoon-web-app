// [DEBUG-595] throwaway: after Back, each distinct scroll place frame by frame, one switch at a time.
import * as playwright from 'playwright';
import { startSite } from './site-pages.mjs';
const L = '/vi/collection/all-lenses';
const MOVES = [['home>list', '/vi/products', `main a[href="${L}"]`], ['list>product', L, 'main a[href*="/product/"]']];
const VARIANTS = { asis: () => {} };
const back = () => new Promise((done) => {
  const old = document.querySelector('main h1'), t0 = performance.now(), seen = [], ev = [];
  const at = () => Math.round(performance.now() - t0), note = (what) => ev.push(`${what}@${at()}:y${Math.round(scrollY)}:h${document.documentElement.scrollHeight}:${old.isConnected ? 'old' : 'new'}`);
  addEventListener('popstate', () => { note('popstate'); queueMicrotask(() => note('micro')); }, { once: true });
  addEventListener('scroll', () => note('scroll'), { once: true });
  for (const [proto, name] of [[Element.prototype, 'scrollIntoView'], [window, 'scrollTo']]) { const real = proto[name]; proto[name] = function (...a) { note(name); return real.apply(this, a); }; }
  const top = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop');
  Object.defineProperty(Element.prototype, 'scrollTop', { ...top, set(v) { note(`scrollTop=${v}`); top.set.call(this, v); } });
  const tick = () => {
    const now = [old.isConnected ? 'old' : 'new', Math.round(scrollY), document.documentElement.scrollHeight].join(' ');
    if (seen.at(-1)?.[1] !== now) seen.push([at(), now]);
    if (at() < 1800) return requestAnimationFrame(tick);
    done({ ev, seen });
  };
  history.back(); tick();
});
const show = (seen) => `${seen.slice(0, 6).map((s) => s.join(' ')).join(', ')}${seen.length > 6 ? ` ... ${seen.length} places, last ${seen.at(-1).join(' ')}` : ''}`;
const site = await startSite('3941');
await Promise.all(['chromium', 'webkit'].map(async (name) => {
  const browser = await playwright[name].launch();
  for (const w of [375, 1440]) for (const [variant, change] of Object.entries({ ...VARIANTS, reduced: VARIANTS.asis })) await Promise.all(MOVES.map(async ([move, from, link]) => {
    const context = await browser.newContext({ viewport: { width: w, height: w > 1000 ? 900 : 812 }, isMobile: w < 1000, hasTouch: w < 1000, locale: 'vi-VN', reducedMotion: variant === 'reduced' ? 'reduce' : 'no-preference' });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    let line;
    try {
      if (!change) await page.addInitScript(() => { const f = (window.__f = []); const t = () => { const y = `new ${Math.round(scrollY)}`; if (f.at(-1)?.[1] !== y) f.push([Math.round(performance.now()), y]); requestAnimationFrame(t); }; t(); });
      await page.goto(site.base + from);
      const a = page.locator(`${link}:visible`).first();
      await a.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForTimeout(700);
      const left = await page.evaluate(() => { document.querySelector('main h1').dataset.old = ''; return Math.round(scrollY); });
      let r;
      if (change) {
        await a.evaluate((e) => e.click());
        await page.waitForFunction(() => !document.querySelector('[data-old]') && document.querySelector('main h1') && !document.querySelector('main [data-slot="skeleton"]'));
        await page.waitForTimeout(700);
        await page.evaluate(change);
        r = await page.evaluate(back);
      } else {
        await page.goto(`${site.base}/vi/about`);
        await page.goBack();
        await page.waitForTimeout(1500);
        r = { ev: [], seen: await page.evaluate(() => window.__f) };
      }
      const places = r.seen.filter((s) => s[1].startsWith('new')).map((s) => +s[1].split(' ')[1]);
      line = `${places.every((y) => Math.abs(y - left) <= 1) ? 'GREEN' : 'RED'} ${name} ${w} ${variant} ${move} left ${left} | ${r.ev.slice(0, 8).join(' ')} | ${show(r.seen)}`;
    } catch (e) { line = `ERROR ${name} ${w} ${variant} ${move} ${e.message.split('\n')[0]}`; }
    console.log(`[DEBUG-595] ${line}`);
    await context.close();
  }));
  // The scrolls the site makes smooth on purpose, the first one after a Back.
  const roll = (page) => page.evaluate(() => new Promise((done) => { const seen = [], t0 = performance.now(); const t = () => { const y = Math.round(scrollY); if (seen.at(-1) !== y) seen.push(y); if (performance.now() - t0 < 2000) return requestAnimationFrame(t); done(seen); }; t(); }));
  for (const reducedMotion of ['no-preference', 'reduce']) for (const [what, from, act] of [
    ['loyalty look-up after Back', '/vi/loyalty', async (page) => {
      await page.locator('footer a[href^="/vi/"]:visible').first().evaluate((e) => e.click());
      await page.waitForFunction(() => location.pathname !== '/vi/loyalty' && document.querySelector('main'));
      await page.waitForTimeout(500);
      await page.goBack();
      const button = page.locator('main button', { hasText: 'Tra cứu hạng' }).last();
      await button.waitFor();
      await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
      await page.waitForTimeout(300);
      return () => button.evaluate((e) => e.click());
    }],
    ['menu group on the list itself', L, async (page) => {
      await page.evaluate(() => scrollTo({ top: 900, behavior: 'instant' }));
      await page.locator('header nav button[aria-expanded]').first().hover();
      const link = page.locator('a[href$="#color"]:visible').first();
      await link.waitFor();
      return () => link.evaluate((e) => e.click());
    }],
    ['page 2', L, async (page) => {
      const link = page.locator('main nav a[href*="page=2"]:visible').first();
      await link.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForTimeout(500);
      return () => link.evaluate((e) => e.click());
    }],
  ]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'vi-VN', reducedMotion });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    let line;
    try {
      await page.goto(site.base + from);
      await page.waitForTimeout(700);
      const go = await act(page), watching = roll(page);
      await go();
      const seen = await watching;
      line = `${seen.length} places: ${seen.slice(0, 6)} ... ${seen.at(-1)}`;
    } catch (e) { line = `ERROR ${e.message.split('\n').slice(0, 2)}`; }
    console.log(`[DEBUG-595] PURPOSE ${name} ${reducedMotion} ${what}: ${line}`);
    await context.close();
  }
  await browser.close();
}));
site.server.kill();
