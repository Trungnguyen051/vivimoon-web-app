import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterContext } from 'next/dist/shared/lib/router-context.shared-runtime';
import type { NextRouter } from 'next/router';
import { atWidth } from '@/tests/at-width';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import { RECENT_SEARCHES_KEY } from '@/features/recent-searches/recent-searches';
import { RememberSearch } from '@/features/recent-searches/remember-search';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { mockSearch } from '@/lib/api/resources/search/mock';
import { SEARCH_MAX_LENGTH, type SearchSuggestions } from '@/lib/api/schemas/search';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { readingMinutes } from '@/lib/editorial/reading-time';
import { specLine } from '@/lib/products/plp-card';
import { readSearch } from '@/lib/search/search-url';
import { formatPrice } from '@/lib/utils/format';
import { GET } from '@/app/api/search/suggest/route';
import { Header } from './header';

/** The router: what a followed link or a sent field opens, whether it takes the place of the step the browser is on, and the page's address. */
const nav = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(async () => {}), address: '' }));
vi.mock('next/navigation', () => ({
  usePathname: () => nav.address.split('?')[0],
  useSearchParams: () => new URLSearchParams(nav.address.split('?')[1]),
  useRouter: () => nav,
}));

const track = vi.hoisted(() => vi.fn());
vi.mock('@/lib/analytics/use-analytics', () => ({ useAnalytics: () => ({ track }) }));

const MENU = await mockCatalog.getProductMenu();
const OPENING = { vi: await mockSearch.getOpeningContent('vi'), en: await mockSearch.getOpeningContent('en') };

const DESKTOP = true;
const PHONE = false;

/** The header over a page, with Search opened from its magnifier. */
async function openSearch({ locale = 'vi', desktop = DESKTOP }: { locale?: Locale; desktop?: boolean } = {}) {
  const turn = atWidth(desktop);
  const dict = getDictionary(locale);
  const page = () => (
    // Outside the app router `next/link` follows this context's router.
    <RouterContext.Provider value={nav as unknown as NextRouter}>
      <Header locale={locale} dict={dict} menu={MENU} opening={OPENING[locale]} />
    </RouterContext.Provider>
  );
  const { rerender } = render(page());
  /** A page that was still loading lands. */
  const land = (address: string) => {
    nav.address = address;
    rerender(page());
  };
  const icon = screen.getByRole('button', { name: dict.common.search });
  await userEvent.click(icon);
  const panel = await screen.findByRole('dialog', { name: dict.common.search });
  return { dict, t: dict.search.panel, land, turn: () => act(turn), icon, panel: within(panel), field: within(panel).getByRole('searchbox') };
}
const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
const stored = () => JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) ?? 'null');

let back: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  vi.clearAllMocks();
  nav.address = '/vi/about';
  localStorage.clear();
  back = vi.spyOn(window.history, 'back');
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('opening and closing the search panel (#489)', () => {
  it.each([['desktop', DESKTOP], ['a phone', PHONE]])('opens with the field focused on %s', async (_, desktop) => {
    const { field } = await openSearch({ desktop });
    expect(field).toHaveFocus();
  });

  it('closes with "Đóng", Escape or a press outside on desktop, gives focus back to the magnifier, and leaves the history alone', async () => {
    const steps = window.history.length;
    const { icon, panel, dict } = await openSearch();

    await userEvent.click(panel.getByRole('button', { name: dict.common.close }));
    await closed();
    await waitFor(() => expect(icon).toHaveFocus());

    await userEvent.click(icon);
    await screen.findByRole('dialog');
    await userEvent.keyboard('{Escape}');
    await closed();
    await waitFor(() => expect(icon).toHaveFocus());

    await userEvent.click(icon);
    await screen.findByRole('dialog');
    await userEvent.click(document.querySelector('[data-slot="popover-backdrop"]')!);
    await closed();

    expect(window.history.length).toBe(steps);
    expect(back).not.toHaveBeenCalled();
  });

  it('adds one history step on a phone, which the back arrow and Escape take back', async () => {
    const steps = window.history.length;
    const { icon, panel, t } = await openSearch({ desktop: PHONE });
    expect(window.history.length).toBe(steps + 1);

    const wentBack = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
    await userEvent.click(panel.getByRole('button', { name: t.back }));
    await closed();
    expect(back).toHaveBeenCalledTimes(1);

    await wentBack;
    await userEvent.click(icon);
    await screen.findByRole('dialog');
    await userEvent.keyboard('{Escape}');
    await closed();
    expect(back).toHaveBeenCalledTimes(2);
  });

  it('closes on the browser’s own Back, without going back once more', async () => {
    await openSearch({ desktop: PHONE });
    window.dispatchEvent(new PopStateEvent('popstate'));
    await closed();
    expect(back).not.toHaveBeenCalled();
  });

  it.each([
    ['another page', '/vi/cart', DESKTOP], ['another page', '/vi/cart', PHONE],
    ['the same page with another query', '/vi/about?page=2', DESKTOP], ['the same page with another query', '/vi/about?page=2', PHONE],
  ])('closes when %s lands under it (%s, desktop %s), and takes no step back out of it', async (_, address, desktop) => {
    const { land } = await openSearch({ desktop });
    land(address);
    await closed();
    expect(back).not.toHaveBeenCalled();
  });

  it('goes back once when the back arrow is pressed twice', async () => {
    const { panel, t } = await openSearch({ desktop: PHONE });
    const arrow = panel.getByRole('button', { name: t.back });
    // jsdom runs no animation, so the panel would be gone before the second press; a browser fades it out first.
    Element.prototype.getAnimations = () => [{ pending: true, finished: new Promise(() => {}) } as unknown as Animation];
    try {
      fireEvent.click(arrow);
      expect(arrow).toBeInTheDocument();
      fireEvent.click(arrow);
      expect(back).toHaveBeenCalledTimes(1);
    } finally {
      delete (Element.prototype as Partial<Element>).getAnimations;
    }
  });

  it('gives the phone’s step back as the screen turns wide, so closing never goes back under a header link', async () => {
    const { turn } = await openSearch({ desktop: PHONE });
    const wentBack = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
    turn();
    expect(back).toHaveBeenCalledTimes(1);
    await act(() => wentBack);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    back.mockClear();
    await userEvent.click(document.querySelector('[data-site-header] a[href="/vi/cart"]')!);
    await closed();
    expect(nav.push.mock.lastCall![0]).toBe('/vi/cart');
    expect(back).not.toHaveBeenCalled();
  });

  it('adds the step as the screen turns narrow, so Back closes the panel there too', async () => {
    const { turn } = await openSearch();
    const step = vi.spyOn(window.history, 'pushState');
    turn();
    expect(step).toHaveBeenCalledTimes(1);
    window.history.back();
    await closed();
  });
});

describe('searching from the panel', () => {
  it('closes the mobile menu it was opened over, since a Search from the results page changes no path', async () => {
    atWidth(PHONE);
    const dict = getDictionary('vi');
    render(<Header locale="vi" dict={dict} menu={MENU} opening={OPENING.vi} />);
    await userEvent.click(screen.getByRole('button', { name: dict.common.menu }));
    await screen.findByRole('dialog', { name: dict.common.menu });
    // The open menu hides the header from assistive tech; the magnifier is still there to be pressed.
    await userEvent.click(screen.getByRole('button', { name: dict.common.search, hidden: true }));
    await userEvent.type(await screen.findByRole('searchbox'), 'gray{Enter}');
    await closed();
  });

  it.each(locales.flatMap((locale) => [[locale, DESKTOP, 'push'], [locale, PHONE, 'replace']] as const))(
    'opens the results page on Enter and closes (%s, desktop %s): %s', async (locale, desktop, how) => {
      const { field } = await openSearch({ locale, desktop });
      await userEvent.type(field, '  đeo lens {Enter}');
      expect(nav[how]).toHaveBeenCalledTimes(1);
      const url = new URL(nav[how].mock.calls[0][0], 'http://x');
      expect(url.pathname).toBe(`/${locale}/search`);
      expect(readSearch(Object.fromEntries(url.searchParams))).toEqual({ q: 'đeo lens', tab: 'all' });
      expect(resolveRoute(SEGMENT_ROOT, pathSegments(url.pathname, { stripLocale: true }))).not.toBeNull();
      await closed();
      expect(back).not.toHaveBeenCalled();
    });

  it.each([['desktop', DESKTOP], ['a phone', PHONE]])('is closed once the results land, also after a second Enter opened it again on %s', async (_, desktop) => {
    const { field, icon, land } = await openSearch({ desktop });
    await userEvent.type(field, 'gray{Enter}');
    await closed();
    await waitFor(() => expect(icon).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await screen.findByRole('dialog');
    land('/vi/search?q=gray');
    await closed();
    expect(back).not.toHaveBeenCalled();
  });

  describe('for the words the results page already shows', () => {
    /** The results page of "gray", whatever else its address asks for; a page load is noted instead of done. */
    async function openOnResults(desktop: boolean, address = '/vi/search?q=gray') {
      nav.address = address;
      const load = { assign: vi.fn(), replace: vi.fn() };
      vi.stubGlobal('location', Object.assign(new URL(address, window.location.origin), load));
      localStorage.setItem(RECENT_SEARCHES_KEY, '["gray"]');
      const opened = await openSearch({ desktop });
      return { ...opened, load: desktop ? load.assign : load.replace };
    }
    const noMove = () => expect([nav.push, nav.replace].flatMap((move) => move.mock.calls)).toEqual([]);

    // Only a page load saves the words again and fills the page's field with them.
    it.each(['/vi/search?q=gray', '/vi/search?q=+gray+&tab=lens'].flatMap((address) => [[address, DESKTOP], [address, PHONE]] as const))(
      'loads the page on Enter (%s, desktop %s)', async (address, desktop) => {
        const { field, load } = await openOnResults(desktop, address);
        await userEvent.type(field, 'gray{Enter}');
        expect(load.mock.calls).toEqual([['/vi/search?q=gray']]);
        noMove();
        await closed();
        expect(back).not.toHaveBeenCalled();
      });

    it.each([['desktop', DESKTOP], ['a phone', PHONE]])('loads the page from a recent search on %s', async (_, desktop) => {
      const { panel, load } = await openOnResults(desktop);
      await userEvent.click(panel.getByRole('link', { name: 'gray' }));
      expect(load.mock.calls).toEqual([['/vi/search?q=gray']]);
      noMove();
      await closed();
    });

    it('loads the page from a popular keyword', async () => {
      const [keyword] = OPENING.vi.keywords;
      const href = `/vi/search?${new URLSearchParams({ q: keyword })}`;
      const { panel, load } = await openOnResults(DESKTOP, href);
      await userEvent.click(panel.getByRole('link', { name: keyword }));
      expect(load.mock.calls).toEqual([[href]]);
      noMove();
    });

    it('loads the page from a suggested keyword', async () => {
      const { keywords: [keyword] } = await mockSearch.getSuggestions({ q: 'gray', locale: 'vi' });
      const href = `/vi/search?${new URLSearchParams({ q: keyword })}`;
      vi.stubGlobal('fetch', (path: string) => GET(new Request(`http://localhost${path}`)));
      const { field, panel, load } = await openOnResults(DESKTOP, href);
      await userEvent.type(field, 'gray');
      await panel.findByRole('heading', { name: getDictionary('vi').search.panel.suggestedKeywords });
      await userEvent.click(panel.getByRole('link', { name: keyword }));
      expect(load.mock.calls).toEqual([[href]]);
      noMove();
    });

    it('moves without a page load for other words', async () => {
      const { field, load } = await openOnResults(DESKTOP);
      await userEvent.type(field, 'olive{Enter}');
      expect(nav.push.mock.calls.map(([href]) => href)).toEqual(['/vi/search?q=olive']);
      expect(load).not.toHaveBeenCalled();
    });
  });

  it('counts the same words again when they are searched for again, from another page', async () => {
    render(<RememberSearch words="hazel" />).unmount();
    const { field } = await openSearch();
    await userEvent.type(field, 'hazel{Enter}');
    render(<RememberSearch words="hazel" />);
    expect(track.mock.calls).toEqual([1, 2].map(() => [{ name: 'search', params: { search_term: 'hazel' } }]));
  });

  it('does nothing on Enter in an empty field, and takes at most 100 characters', async () => {
    const { field } = await openSearch();
    await userEvent.type(field, '{Enter}   {Enter}');
    expect(nav.push).not.toHaveBeenCalled();
    expect(field).toHaveFocus();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(field).toHaveAttribute('maxlength', String(SEARCH_MAX_LENGTH));
    expect(SEARCH_MAX_LENGTH).toBe(100);
  });

  it('is a GET form to the results page, so it searches without JavaScript', async () => {
    const { field } = await openSearch();
    expect(field.closest('form')).toHaveAttribute('action', '/vi/search');
    expect(field).toHaveAttribute('name', 'q');
  });
});

describe('what the panel shows before typing', () => {
  it.each(locales)('shows the popular keywords and the best-sellers as received, and no recent block without one (%s)', async (locale) => {
    const { dict, t, panel } = await openSearch({ locale });
    expect(panel.getAllByRole('heading').map((h) => h.textContent)).toEqual([dict.search.popularKeywords, t.bestSellers]);
    const links = panel.getAllByRole('link');
    const { keywords, lenses } = OPENING[locale];
    expect(links.slice(0, keywords.length).map((a) => a.textContent)).toEqual(keywords);
    for (const [i, keyword] of keywords.entries()) {
      const url = new URL(links[i].getAttribute('href')!, 'http://x');
      expect([url.pathname, readSearch(Object.fromEntries(url.searchParams))]).toEqual([`/${locale}/search`, { q: keyword, tab: 'all' }]);
    }
    expect(links.slice(keywords.length).map((a) => a.getAttribute('href'))).toEqual(lenses.map((lens) => `/${locale}/product/${lens.slug}`));
  });

  it.each([['desktop', DESKTOP, 'push'], ['a phone', PHONE, 'replace']] as const)(
    'closes when any of its links is followed on %s, and takes no step back', async (_, desktop, how) => {
      localStorage.setItem(RECENT_SEARCHES_KEY, '["gray"]');
      const { icon, panel } = await openSearch({ desktop });
      const hrefs = panel.getAllByRole('link').map((a) => a.getAttribute('href')!);
      expect(hrefs).toHaveLength(1 + OPENING.vi.keywords.length + OPENING.vi.lenses.length);
      // One of each kind: a recent search, a popular keyword, a best-seller.
      for (const [n, href] of [hrefs[0], hrefs[1], hrefs.at(-1)!].entries()) {
        if (n > 0) await userEvent.click(icon);
        const dialog = within(await screen.findByRole('dialog'));
        await userEvent.click(dialog.getAllByRole('link').find((a) => a.getAttribute('href') === href)!);
        expect(nav[how].mock.lastCall![0]).toBe(href);
        await closed();
      }
      expect(back).not.toHaveBeenCalled();
      // Nothing is saved here: the results page saves a Search as it opens.
      expect(stored()).toEqual(['gray']);
    });

  it.each(locales)('lists this device’s recent searches; × removes one and searches nothing, and the button clears all (%s)', async (locale) => {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(['Mocha Brown', 'lens cận', 'Olive Air']));
    const { t, panel, field } = await openSearch({ locale });
    const recent = () => panel.getByRole('heading', { name: t.recent }).closest('section')!;
    const chips = () => within(recent()).getAllByRole('link').map((a) => a.textContent);
    expect(chips()).toEqual(['Mocha Brown', 'lens cận', 'Olive Air']);
    expect(within(recent()).getByRole('link', { name: 'lens cận' })).toHaveAttribute('href', `/${locale}/search?${new URLSearchParams({ q: 'lens cận' })}`);

    await userEvent.click(panel.getByRole('button', { name: fill(t.removeRecent, { q: 'lens cận' }) }));
    expect(chips()).toEqual(['Mocha Brown', 'Olive Air']);
    expect(stored()).toEqual(['Mocha Brown', 'Olive Air']);
    expect(nav.push).not.toHaveBeenCalled();
    expect(field).toHaveFocus();
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await userEvent.click(panel.getByRole('button', { name: t.clearRecent }));
    expect(panel.queryByRole('heading', { name: t.recent })).not.toBeInTheDocument();
    expect(stored()).toEqual([]);
  });

  it('still opens and searches when storage is malformed', async () => {
    localStorage.setItem(RECENT_SEARCHES_KEY, '{"not":"a list"}');
    const { t, panel, field } = await openSearch();
    expect(panel.queryByRole('heading', { name: t.recent })).not.toBeInTheDocument();
    await userEvent.type(field, 'gray{Enter}');
    expect(nav.push).toHaveBeenCalledTimes(1);
  });

  it.each(locales)('shows each best-seller’s name, spec line and card price as the API sends it, and opens its page (%s)', async (locale) => {
    const { dict, panel } = await openSearch({ locale });
    const { lenses } = OPENING[locale];
    const rows = panel.getAllByRole('link').slice(-lenses.length);
    expect(rows.map((row) => row.textContent)).toEqual(
      lenses.map((lens) => `${lens.name}${specLine(lens, dict, '·')}${formatPrice(lens.cardPrice!.price, lens.cardPrice!.currency, locale)}`),
    );
    for (const row of rows) expect(resolveRoute(SEGMENT_ROOT, pathSegments(row.getAttribute('href')!, { stripLocale: true }))).not.toBeNull();
  });
});

describe('what the panel suggests while typing (#490)', () => {
  const ROUTE = '/api/search/suggest';
  /** The browser's fetch, answered by the route itself unless a test says otherwise. */
  let asked: ReturnType<typeof vi.fn<(path: string, init?: RequestInit) => Promise<Response>>>;
  const fromRoute = (path: string) => GET(new Request(`http://localhost${path}`));
  beforeEach(() => {
    asked = vi.fn(fromRoute);
    vi.stubGlobal('fetch', asked);
  });
  const wordsAsked = () => asked.mock.calls.map(([path]) => new URL(path, 'http://x')).map((url) => [url.pathname, url.searchParams.get('q')]);

  /** Opens Search and puts time in the test's hands. */
  async function openTyping(options?: Parameters<typeof openSearch>[0]) {
    const opened = await openSearch(options);
    vi.useFakeTimers();
    return { ...opened, type: (text: string) => fireEvent.change(opened.field, { target: { value: text } }) };
  }
  const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  const headings = () => within(screen.getByRole('dialog')).queryAllByRole('heading').map((h) => h.textContent);
  const hrefs = () => within(screen.getByRole('dialog')).queryAllByRole('link').map((a) => a.getAttribute('href'));

  it('asks once typing has stopped for 300ms, and only then', async () => {
    const { type } = await openTyping();
    type('gr');
    await wait(299);
    type('gray');
    await wait(299);
    expect(asked).not.toHaveBeenCalled();
    await wait(1);
    expect(wordsAsked()).toEqual([[ROUTE, 'gray']]);
    // A space more is the same words.
    type('gray ');
    await wait(1000);
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it('shows the opening content with fewer than 2 characters, before and after a suggestion, and asks nothing', async () => {
    const { type, dict, t } = await openTyping();
    const openingHeads = [dict.search.popularKeywords, t.bestSellers];
    type(' g ');
    await wait(1000);
    expect(asked).not.toHaveBeenCalled();
    expect(headings()).toEqual(openingHeads);
    type('gray');
    // Nothing flickers while the answer is on its way.
    expect(headings()).toEqual(openingHeads);
    await wait(300);
    expect(headings()).not.toEqual(openingHeads);
    type('g');
    expect(headings()).toEqual(openingHeads);
  });

  it('drops a slow answer for words the field no longer holds', async () => {
    const { type } = await openTyping();
    let answerSlowly = () => {};
    asked.mockImplementationOnce((path) => new Promise((resolve) => { answerSlowly = () => resolve(fromRoute(path)); }));
    type('gray');
    await wait(300);
    type('sandkiss');
    await wait(300);
    const shown = hrefs();
    expect(shown).toContain('/vi/product/sandkiss');
    answerSlowly();
    await wait(1000);
    expect(hrefs()).toEqual(shown);
    expect(wordsAsked()).toEqual([[ROUTE, 'gray'], [ROUTE, 'sandkiss']]);
  });

  it('drops a slow answer once the field is emptied', async () => {
    const { type, dict, t } = await openTyping();
    let answerSlowly = () => {};
    asked.mockImplementationOnce((path) => new Promise((resolve) => { answerSlowly = () => resolve(fromRoute(path)); }));
    type('gray');
    await wait(300);
    fireEvent.click(screen.getByRole('button', { name: dict.search.field.clear }));
    answerSlowly();
    await wait(1000);
    expect(headings()).toEqual([dict.search.popularKeywords, t.bestSellers]);
  });

  it.each(locales)('shows keywords, lenses and Articles as received, each opening its page, and no "see all" (%s)', async (locale) => {
    const { type, dict, t, panel } = await openTyping({ locale });
    type('lens');
    await wait(300);
    const found = await mockSearch.getSuggestions({ q: 'lens', locale });
    expect(headings()).toEqual([t.suggestedKeywords, dict.search.tabs.lens, dict.search.tabs.blog]);
    expect(hrefs()).toEqual([
      ...found.keywords.map((q) => `/${locale}/search?${new URLSearchParams({ q })}`),
      ...found.lenses.map((lens) => `/${locale}/product/${lens.slug}`),
      ...found.articles.map((article) => `/${locale}/articles/${article.slug}`),
    ]);
    for (const href of hrefs()) expect(resolveRoute(SEGMENT_ROOT, pathSegments(new URL(href!, 'http://x').pathname, { stripLocale: true }))).not.toBeNull();
    expect(panel.getByText(fillCount(t.count, found.lensTotal, locale))).toBeInTheDocument();
    expect(panel.getByText(fillCount(t.count, found.articleTotal, locale))).toBeInTheDocument();
    const lens = found.lenses[0];
    expect(panel.getAllByRole('link')[found.keywords.length]).toHaveTextContent(formatPrice(lens.cardPrice!.price, lens.cardPrice!.currency, locale), { normalizeWhitespace: false });
    const [article] = found.articles;
    const minutes = fill(dict.articles.readingTime, { count: readingMinutes(article.body[locale]) });
    expect(panel.getAllByRole('link')[found.keywords.length + found.lenses.length]).toHaveTextContent(`${article.title[locale]}${t.article} · ${minutes}`);
    expect(panel.getByRole('status')).toBeEmptyDOMElement();
  });

  it('colours the typed words in lens names, not in keywords or Article titles', async () => {
    const { type } = await openTyping();
    type('GRAY');
    await wait(300);
    const marked = [...screen.getByRole('dialog').querySelectorAll('mark')];
    expect(marked.map((mark) => mark.textContent)).toEqual(['Gray', 'Gray']);
    for (const mark of marked) expect(mark.closest('a')!.getAttribute('href')).toMatch(/^\/vi\/product\//);
  });

  it.each([['desktop', DESKTOP, 'push'], ['a phone', PHONE, 'replace']] as const)(
    'closes when a suggestion is opened on %s, and takes no step back', async (_, desktop, how) => {
      const { type, icon } = await openTyping({ desktop });
      for (const path of ['/vi/search', '/vi/product/', '/vi/articles/']) {
        if (!screen.queryByRole('dialog')) {
          await userEvent.click(icon);
          await screen.findByRole('dialog');
          vi.useFakeTimers();
          fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'gray' } });
        } else type('gray');
        await wait(300);
        vi.useRealTimers();
        const link = within(screen.getByRole('dialog')).getAllByRole('link').find((a) => a.getAttribute('href')!.startsWith(path))!;
        const href = link.getAttribute('href');
        await userEvent.click(link);
        expect(nav[how].mock.lastCall![0]).toBe(href);
        await closed();
      }
      expect(back).not.toHaveBeenCalled();
    });

  it.each([['desktop', DESKTOP], ['a phone', PHONE]])('fills the field from a keyword’s arrow without searching, keeps focus there and asks again on %s', async (_, desktop) => {
    const { type, t, field, panel } = await openTyping({ desktop });
    type('gray');
    await wait(300);
    const arrow = panel.getByRole('button', { name: fill(t.fill, { q: 'savage gray' }) });
    arrow.focus();
    fireEvent.click(arrow);
    expect(field).toHaveValue('savage gray');
    expect(field).toHaveFocus();
    await wait(300);
    expect(wordsAsked()).toEqual([[ROUTE, 'gray'], [ROUTE, 'savage gray']]);
    expect(nav.push).not.toHaveBeenCalled();
    expect(nav.replace).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it.each(['keywords', 'lenses', 'articles'] as const)('leaves out %s with no suggestion, heading included', async (kind) => {
    const { type, dict, t } = await openTyping();
    const found: SearchSuggestions = { ...await mockSearch.getSuggestions({ q: 'gray', locale: 'vi' }), [kind]: [] };
    asked.mockResolvedValueOnce(Response.json({ ok: true, data: found }));
    type('gray');
    await wait(300);
    const heads = { keywords: t.suggestedKeywords, lenses: dict.search.tabs.lens, articles: dict.search.tabs.blog };
    expect(headings()).toEqual(Object.entries(heads).filter(([k]) => k !== kind).map(([, head]) => head));
  });

  it.each(locales)('shows only the field when nothing is suggested, says so in a region that was there before, and still searches (%s)', async (locale) => {
    const { type, t, panel, field } = await openTyping({ locale });
    const region = panel.getByRole('status');
    expect(region).toBeEmptyDOMElement();
    type('kính râm');
    await wait(300);
    expect(panel.getByRole('status')).toBe(region);
    expect(region).toHaveTextContent(t.nothing);
    expect([headings(), hrefs()]).toEqual([[], []]);
    // Emptied for the next words, so nothing suggested again is read out again.
    type('kính râm đen');
    expect(region).toBeEmptyDOMElement();
    expect(headings()).toEqual([]);
    await wait(300);
    expect(region).toHaveTextContent(t.nothing);
    fireEvent.submit(field.closest('form')!);
    expect(nav.push.mock.lastCall![0]).toBe(`/${locale}/search?${new URLSearchParams({ q: 'kính râm đen' })}`);
  });

  it.each(locales)('says in one line that the request failed, still searches, and suggests again for the next words (%s)', async (locale) => {
    const { type, t, panel, field } = await openTyping({ locale });
    asked.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    type('gray');
    await wait(300);
    expect(panel.getByRole('status')).toHaveTextContent(t.failed);
    expect([headings(), hrefs()]).toEqual([[], []]);
    type('savage');
    await wait(300);
    expect(panel.getByRole('status')).toBeEmptyDOMElement();
    expect(hrefs()).toContain(`/${locale}/product/savage-gray`);
    asked.mockResolvedValueOnce(Response.json({ ok: false, error: { code: 'internal', message: 'x' } }, { status: 500 }));
    type('gray');
    await wait(300);
    expect(panel.getByRole('status')).toHaveTextContent(t.failed);
    fireEvent.submit(field.closest('form')!);
    expect(nav.push.mock.lastCall![0]).toBe(`/${locale}/search?q=gray`);
  });
});
