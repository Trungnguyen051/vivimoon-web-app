import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterContext } from 'next/dist/shared/lib/router-context.shared-runtime';
import type { NextRouter } from 'next/router';
import { atWidth } from '@/tests/at-width';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import { RECENT_SEARCHES_KEY } from '@/features/recent-searches/recent-searches';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { mockSearch } from '@/lib/api/resources/search/mock';
import { SEARCH_MAX_LENGTH } from '@/lib/api/schemas/search';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { specLine } from '@/lib/products/plp-card';
import { readSearch } from '@/lib/search/search-url';
import { formatPrice } from '@/lib/utils/format';
import { Header } from './header';

/** The router: what a followed link or a sent field opens, and whether it takes the place of the step the browser is on. */
const nav = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(async () => {}) }));
vi.mock('next/navigation', () => ({
  usePathname: () => '/vi/about',
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => nav,
}));

const MENU = await mockCatalog.getProductMenu();
const OPENING = { vi: await mockSearch.getOpeningContent('vi'), en: await mockSearch.getOpeningContent('en') };

const DESKTOP = true;
const PHONE = false;

/** The header over a page, with Search opened from its magnifier. */
async function openSearch({ locale = 'vi', desktop = DESKTOP }: { locale?: Locale; desktop?: boolean } = {}) {
  const turn = atWidth(desktop);
  const dict = getDictionary(locale);
  render(
    // Outside the app router `next/link` follows this context's router.
    <RouterContext.Provider value={nav as unknown as NextRouter}>
      <Header locale={locale} dict={dict} menu={MENU} opening={OPENING[locale]} />
    </RouterContext.Provider>,
  );
  const icon = screen.getByRole('button', { name: dict.common.search });
  await userEvent.click(icon);
  const panel = await screen.findByRole('dialog', { name: dict.common.search });
  return { dict, t: dict.search.panel, turn: () => act(turn), icon, panel: within(panel), field: within(panel).getByRole('searchbox') };
}
const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
const stored = () => JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) ?? 'null');

let back: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  back = vi.spyOn(window.history, 'back');
});
afterEach(() => vi.restoreAllMocks());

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

  it('keeps its opening content whatever is typed, until suggestions arrive (#490)', async () => {
    const { field, panel, dict } = await openSearch();
    await userEvent.type(field, 'gray');
    expect(panel.getByRole('heading', { name: dict.search.popularKeywords })).toBeInTheDocument();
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
