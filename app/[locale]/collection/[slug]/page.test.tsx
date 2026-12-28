import { Suspense, isValidElement, use, useState } from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import ListingLayout from './layout';
import CollectionPage from './page';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { LISTING_PAGE_SIZE, LISTING_SORTS, type Product } from '@/lib/api/schemas/catalog';
import { CARD_VIEWS, cardImage } from '@/lib/products/plp-card';
import { DELETED_COLLECTION_SLUGS } from '@/tests/deleted-collections';
import { SEARCH_MAX_LENGTH } from '@/lib/api/schemas/search';
import { quiz } from '@/content/mock/quiz';
import { fill } from '@/lib/i18n/fill';
import { DESKTOP_COOKIE, QUIZ_CLOSED_COOKIE, browserMarks, clearQuizClosed, listingSize, markDesktop, markFiltersHidden, markQuizClosed, type ListingMarks } from '@/lib/products/listing-marks';
import { atWidth } from '@/tests/at-width';
import { SESSION_COOKIE } from '@/lib/auth/session-cookie';
import { pageBoxHidden } from '@/components/commerce/collection-filters';
import { ListingQuizCard } from '@/components/commerce/quiz-card';
import { GUEST_RX_KEY, useGuestRxStore } from '@/features/session/default-rx';
import { useSessionStore } from '@/features/session/session-store';

let search = '';
let pathname = '/vi/collection/all-lenses';
const push = vi.fn();
const replace = vi.fn();
const refresh = vi.fn();
vi.mock('next/headers', () => import('@/tests/browser-cookies'));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push, replace, refresh, prefetch: vi.fn() }),
  usePathname: () => pathname,
  useSearchParams: () => new URLSearchParams(search),
}));

type SearchParams = Record<string, string | string[] | undefined>;

/** The page in its layout, as the server renders it at an address, with the real dictionary and the mock catalog. */
async function drawn(address: string, locale: 'vi' | 'en') {
  const url = new URL(address, 'https://vivimoon.test');
  search = url.search;
  pathname = url.pathname;
  const slug = url.pathname.split('/collection/')[1];
  const searchParams: SearchParams = Object.fromEntries(url.searchParams);
  const params = Promise.resolve({ locale, slug });
  return ListingLayout({ params, children: await CollectionPage({ params, searchParams: Promise.resolve(searchParams) }) });
}

async function open(address: string, locale: 'vi' | 'en' = 'vi') {
  cleanup();
  const view = render(await drawn(address, locale));
  // `answer` is the server's to a refresh: the page again, over the one on screen.
  return { ...view, answer: async () => view.rerender(await drawn(address, locale)) };
}

/** The lenses the grid shows, in order, by the product page each card opens. */
const gridNames = (all: { slug: string }[]) => all.map((p) => p.slug);
const shownNames = async () =>
  [...document.querySelectorAll('a[aria-hidden="true"][href*="/product/"]')].map((a) => a.getAttribute('href')!.split('/product/')[1]);

/** The page the pagination marks current. */
const currentPage = () =>
  within(screen.getByRole('navigation', { name: getDictionary('vi').collection.pagination.label })).getByRole('link', { current: 'page' });

/** Where the last router call went: the address a click leads to. */
const lastNavigation = (router: typeof push) => router.mock.lastCall![0] as string;

/** The picture a lens's card shows, read through the link the picture opens. */
const cardPicture = (p: Product) =>
  document.querySelector(`a[href$="/product/${p.slug}"][aria-hidden="true"] img`)?.getAttribute('src');

describe('the product list page (spec #365, #368)', () => {
  beforeEach(() => {
    search = '';
    push.mockClear();
    replace.mockClear();
  });

  it('shows the first page of 8 lenses in the default order', async () => {
    await open('/vi/collection/all-lenses');
    const { products } = (await mockCatalog.getListing())!;
    expect(products).toHaveLength(LISTING_PAGE_SIZE);
    expect(await shownNames()).toEqual(gridNames(products));
  });

  it('loads the first lens’s picture at once and the others as they near the screen (#587)', async () => {
    const { container } = await open('/vi/collection/all-lenses');
    const pictures = [...container.querySelectorAll('a[aria-hidden="true"][href*="/product/"] img')];
    expect(pictures.map((img) => img.getAttribute('loading'))).toEqual(['eager', ...Array(LISTING_PAGE_SIZE - 1).fill('lazy')]);
  });

  // Without it a page number scrolls the list's top under the sticky header; the landing itself is a browser's to show.
  it('gives the list’s outer container the scroll margin Search has, for a page number to land by', async () => {
    const { container } = await open('/vi/collection/all-lenses?page=2');
    expect(container.querySelector('[data-filters]')!.parentElement).toHaveClass('scroll-mt-32');
  });

  // The answer may come before the loading screen shows, so the page needs the mark as well; the scroll itself is a browser's to show.
  it('starts at the top of the document as it opens, and at the list for a change in place (#607)', async () => {
    const page = await drawn('/vi/collection/all-lenses', 'vi');
    const mark = '<span aria-hidden="true" class="absolute top-0 left-0"></span>';
    expect(renderToString(page)).toContain(mark);
    const { container } = render(page);
    await waitFor(() => expect(container.innerHTML).not.toContain(mark));
  });

  it.each(locales)('draws the kit’s Pagination with each number a link, followed to the page it names (%s)', async (locale) => {
    const dict = getDictionary(locale);
    const { total } = (await mockCatalog.getListing())!;
    const pages = Math.ceil(total / LISTING_PAGE_SIZE);
    await open(`/${locale}/collection/all-lenses?sort=price-asc`, locale);
    const nav = screen.getByRole('navigation', { name: dict.collection.pagination.label });
    const numbers = within(nav).getAllByRole('link').filter((a) => /^\d+$/.test(a.textContent ?? ''));
    expect(numbers.map((a) => a.textContent)).toEqual(Array.from({ length: pages }, (_, i) => String(i + 1)));
    expect(numbers[0]).toHaveAttribute('aria-current', 'page');
    expect(numbers[0]).toHaveAttribute('href', `/${locale}/collection/all-lenses?sort=price-asc`);

    for (const link of numbers.slice(1)) {
      const href = link.getAttribute('href')!;
      const n = Number(link.textContent);
      expect(href).toBe(`/${locale}/collection/all-lenses?sort=price-asc&page=${n}`);
      await open(href, locale);
      const expected = (await mockCatalog.getListing({ sort: 'price-asc', page: n }))!.products;
      const current = within(screen.getByRole('navigation', { name: dict.collection.pagination.label }))
        .getByRole('link', { current: 'page' });
      expect(current).toHaveTextContent(String(n));
      for (const p of expected) expect(screen.getAllByText(p.name).length, p.name).toBeGreaterThan(0);
    }
  });

  it('names the arrows and greys the one with nowhere to go', async () => {
    const dict = getDictionary('vi');
    await open('/vi/collection/all-lenses?page=2');
    expect(screen.getByRole('link', { name: dict.collection.pagination.previous })).toHaveAttribute('href', '/vi/collection/all-lenses');
    expect(screen.getByRole('link', { name: dict.collection.pagination.next })).toHaveAttribute('href', '/vi/collection/all-lenses?page=3');
    await open('/vi/collection/all-lenses');
    expect(screen.getByRole('link', { name: dict.collection.pagination.previous })).toHaveAttribute('aria-disabled', 'true');
  });

  it('opens a page past the end on the last page', async () => {
    const { total } = (await mockCatalog.getListing())!;
    const last = Math.ceil(total / LISTING_PAGE_SIZE);
    await open('/vi/collection/all-lenses?page=99');
    expect(currentPage()).toHaveTextContent(String(last));
  });

  it('reads a malformed page, and the old show and price params, as nothing', async () => {
    const { products } = (await mockCatalog.getListing())!;
    await open('/vi/collection/all-lenses?page=abc&show=24&minPrice=1&maxPrice=2&quiz=experience-never');
    expect(await shownNames()).toEqual(gridNames(products));
    expect(currentPage()).toHaveTextContent('1');
  });

  it('draws no pagination when the list fits one page', async () => {
    await open('/vi/collection/all-lenses?color=vivid');
    expect(screen.queryByRole('navigation', { name: getDictionary('vi').collection.pagination.label })).not.toBeInTheDocument();
  });

  it('narrows the grid by a filter from the read, its option ticked', async () => {
    const { groups } = (await mockCatalog.getListing())!;
    const occasion = groups.find((g) => g.id === 'occasion')!.options[3];
    await open(`/vi/collection/all-lenses?occasion=${occasion.id}`);
    const { products } = (await mockCatalog.getListing({ occasion: occasion.id }))!;
    for (const p of products) expect(screen.getAllByText(p.name).length).toBeGreaterThan(0);
    expect(within(screen.getByRole('complementary')).getByRole('checkbox', { name: occasion.label.vi })).toBeChecked();
  });

  it.each(locales)('shows the kit’s Empty with "Xoá lọc", which clears the filters and keeps the power and sort (%s)', async (locale) => {
    const dict = getDictionary(locale);
    await open(`/${locale}/collection/all-lenses?color=vivid&price=over-500k&sort=newest&rx=-1,-1`, locale);
    expect(screen.getByText(dict.collection.noResults)).toBeInTheDocument();
    const clear = screen.getByRole('link', { name: dict.filters.clearFilters });
    expect(clear).toHaveAttribute('href', `/${locale}/collection/all-lenses?sort=newest&rx=-1%2C-1`);
    await open(clear.getAttribute('href')!, locale);
    expect(screen.queryByText(dict.collection.noResults)).not.toBeInTheDocument();
  });

  it('offers no "Xoá lọc" in an empty list with no filter on', async () => {
    const dict = getDictionary('vi');
    // A Collection with nothing stocked in -10 for both eyes: the power narrows it, and is not a filter.
    const totals = await Promise.all(['beginner-friendly', 'new-arrivals', 'sale', 'bestsellers'].map(
      async (slug) => [slug, (await mockCatalog.getListing({ rx: '-10,-10' }, slug))!.total] as const,
    ));
    const slug = totals.find(([, total]) => total === 0)?.[0];
    expect(slug, 'a Collection empty in -10').toBeDefined();
    await open(`/vi/collection/${slug}?rx=-10,-10`);
    expect(screen.getByText(dict.collection.noResults)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: dict.filters.clearFilters })).not.toBeInTheDocument();
  });

  describe('crumb and banner', () => {
    it.each(locales)('reads "Sản phẩm", followed to Products Home, then the Collection’s title (%s)', async (locale) => {
      const dict = getDictionary(locale);
      const { collection } = (await mockCatalog.getListing())!;
      await open(`/${locale}/collection/all-lenses`, locale);
      const crumb = screen.getByRole('navigation', { name: dict.common.breadcrumb });
      expect(within(crumb).getByRole('link', { name: dict.nav.products })).toHaveAttribute('href', `/${locale}/products`);
      expect(within(crumb).getByText(collection.title[locale])).toHaveAttribute('aria-current', 'page');
    });

    it.each(locales)('shows the Collection’s banner, its title as the one heading, and no count line (%s)', async (locale) => {
      const dict = getDictionary(locale);
      const { collection, total } = (await mockCatalog.getListing())!;
      const { container } = await open(`/${locale}/collection/all-lenses`, locale);
      expect(collection.title).toEqual({ vi: 'Tất cả mẫu lens', en: 'All lenses' });
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(collection.title[locale]);
      expect(container.querySelector(`img[src*="${encodeURIComponent(collection.bannerImage)}"]`)).not.toBeNull();
      expect(screen.queryByText(new RegExp(`${total} ${dict.collection.productsLabel}`))).not.toBeInTheDocument();
    });

    it.each(['new-arrivals', 'bestsellers', 'sale', 'beginner-friendly'])('renders %s on the same page with its own crumb and banner', async (slug) => {
      const collection = (await mockCatalog.getCollection(slug))!;
      const { container } = await open(`/vi/collection/${slug}`);
      const crumb = screen.getByRole('navigation', { name: getDictionary('vi').common.breadcrumb });
      expect(within(crumb).getByText(collection.title.vi)).toHaveAttribute('aria-current', 'page');
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(collection.title.vi);
      expect(container.querySelector(`img[src*="${encodeURIComponent(collection.bannerImage)}"]`)).not.toBeNull();
    });
  });

  describe('the three views', () => {
    it.each(locales)('offers Cận mắt, Lens and Ảnh mẫu, with Cận mắt chosen and unwritten (%s)', async (locale) => {
      const dict = getDictionary(locale);
      await open(`/${locale}/collection/all-lenses`, locale);
      const views = within(screen.getByRole('group', { name: dict.collection.imageView }));
      expect(views.getAllByRole('button').map((b) => b.textContent)).toEqual(CARD_VIEWS.map((view) => dict.collection.views[view]));
      expect(views.getByRole('button', { pressed: true })).toHaveTextContent(dict.collection.views.closeUp);
      expect(screen.queryByRole('tab')).not.toBeInTheDocument();
      // Pressing the chosen view keeps it and goes nowhere.
      await userEvent.click(views.getByRole('button', { pressed: true }));
      expect(replace).not.toHaveBeenCalled();
    });

    it.each(CARD_VIEWS.filter((v) => v !== 'closeUp'))('switches every card to the %s picture, keeping page, filters and sort', async (view) => {
      const dict = getDictionary('vi');
      const at = '/vi/collection/all-lenses?replacement=monthly&sort=price-asc&page=2';
      await open(at);
      const views = () => within(screen.getByRole('group', { name: dict.collection.imageView }));
      await userEvent.click(views().getByRole('button', { name: dict.collection.views[view] }));
      const next = lastNavigation(replace);
      expect(next).toBe(`${at}&view=${view}`);

      await open(next);
      expect(views().getByRole('button', { pressed: true })).toHaveTextContent(dict.collection.views[view]);
      const { products } = (await mockCatalog.getListing({ replacement: 'monthly', sort: 'price-asc', page: 2 }))!;
      expect(products.length).toBeGreaterThan(0);
      for (const p of products) expect(cardPicture(p), p.name).toContain(encodeURIComponent(cardImage(p, view)));
    });

    it('shows the Cận mắt picture the lens carries, and its first picture when it carries none', async () => {
      const { products } = (await mockCatalog.getListing())!;
      await open('/vi/collection/all-lenses');
      for (const p of products) {
        expect(cardPicture(p), p.name).toContain(encodeURIComponent(p.cardImages?.closeUp ?? p.images[0]));
      }
      // Both kinds are on the page, so both paths are walked.
      expect(products.some((p) => p.cardImages?.closeUp)).toBe(true);
      expect(products.some((p) => !p.cardImages?.closeUp)).toBe(true);
    });
  });

  describe('the sort', () => {
    it.each(locales)('is the kit’s Select reading "Mặc định", with the six sorts in order (%s)', async (locale) => {
      const dict = getDictionary(locale);
      await open(`/${locale}/collection/all-lenses`, locale);
      const box = screen.getByRole('combobox', { name: dict.filters.sort });
      expect(box).toHaveTextContent(dict.filters.sorts.default);
      await userEvent.click(box);
      expect((await screen.findAllByRole('option')).map((o) => o.textContent))
        .toEqual(LISTING_SORTS.map((sort) => dict.filters.sorts[sort]));
    });

    it('reads the labels as the frame writes them', () => {
      expect(LISTING_SORTS.map((sort) => getDictionary('vi').filters.sorts[sort])).toEqual([
        'Mặc định', 'Bán chạy', 'Mới nhất', 'Giá thấp đến cao', 'Giá cao đến thấp', '% Giảm giá nhiều',
      ]);
    });

    it.each(LISTING_SORTS)('orders the grid by %s, back on page 1 with the filters kept', async (sort) => {
      const dict = getDictionary('vi');
      await open(`/vi/collection/all-lenses?replacement=monthly${sort === 'default' ? '&sort=newest' : ''}&page=2`);
      await userEvent.click(screen.getByRole('combobox', { name: dict.filters.sort }));
      await userEvent.click(await screen.findByRole('option', { name: dict.filters.sorts[sort] }));
      const next = lastNavigation(push);
      expect(next).toBe(`/vi/collection/all-lenses?replacement=monthly${sort === 'default' ? '' : `&sort=${sort}`}`);

      await open(next);
      const { products } = (await mockCatalog.getListing({ replacement: 'monthly', sort }))!;
      expect(await shownNames()).toEqual(gridNames(products));
    });
  });

  describe('hiding the filters (desktop)', () => {
    beforeEach(() => markFiltersHidden(false));

    it.each(locales)('"Ẩn bộ lọc" hides the column and "Hiện bộ lọc" brings it back, the address untouched (%s)', async (locale) => {
      const dict = getDictionary(locale);
      const { answer } = await open(`/${locale}/collection/all-lenses?color=brown`, locale);
      const column = () => screen.queryByRole('complementary');
      expect(column()).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: dict.filters.hide }));
      await answer();
      expect(column()).not.toBeInTheDocument();
      // The grid widens: the frame the grid reads its columns from says the column is hidden.
      expect(screen.getByRole('button', { name: dict.filters.show }).closest('[data-filters]')).toHaveAttribute('data-filters', 'hidden');

      await userEvent.click(screen.getByRole('button', { name: dict.filters.show }));
      await answer();
      expect(column()).toBeInTheDocument();
      expect(push).not.toHaveBeenCalled();
      expect(replace).not.toHaveBeenCalled();
    });

    it.each(locales)('the button is announced as open or closed, and names the column it opens, never as pressed (%s)', async (locale) => {
      const dict = getDictionary(locale);
      const { answer } = await open(`/${locale}/collection/all-lenses`, locale);
      const hide = screen.getByRole('button', { name: dict.filters.hide, expanded: true });
      expect(hide).toHaveAttribute('aria-controls', screen.getByRole('complementary').id);
      expect(hide).not.toHaveAttribute('aria-pressed');

      await userEvent.click(hide);
      await answer();
      const show = screen.getByRole('button', { name: dict.filters.show, expanded: false });
      expect(show).toHaveFocus();
      await userEvent.keyboard('{Enter}');
      await answer();
      expect(screen.getByRole('button', { name: dict.filters.hide, expanded: true })).toHaveFocus();
    });

    it.each(locales)('"Bộ lọc" on a phone is announced as opening a pop-up, never as pressed (%s)', async (locale) => {
      const dict = getDictionary(locale);
      await open(`/${locale}/collection/all-lenses`, locale);
      const trigger = screen.getByRole('button', { name: dict.filters.sidebar.title });
      expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
      expect(trigger).not.toHaveAttribute('aria-pressed');
    });

    it('keeps the filters hidden on the next visit, until the mark goes with the browser', async () => {
      const dict = getDictionary('vi');
      await open('/vi/collection/all-lenses');
      await userEvent.click(screen.getByRole('button', { name: dict.filters.hide }));
      await open('/vi/collection/all-lenses');
      expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
      markFiltersHidden(false);
      await open('/vi/collection/all-lenses');
      expect(screen.getByRole('complementary')).toBeInTheDocument();
    });
  });

  it.each(DELETED_COLLECTION_SLUGS)('answers 404 for the deleted Collection %s', async (slug) => {
    expect(await mockCatalog.getCollection(slug)).toBeNull();
    await expect(open(`/vi/collection/${slug}`)).rejects.toThrow();
  });

  describe.each(locales)('an old link with an empty or overlong ?q= (%s, #487); the proxy forwards the others', (locale) => {
    it.each(['q=', 'q=%20%20', `q=${'a'.repeat(SEARCH_MAX_LENGTH + 1)}`])('opens the list as without it for %s', async (query) => {
      await open(`/${locale}/collection/all-lenses?color=brown&${query}`, locale);
      expect(await shownNames()).toEqual(gridNames((await mockCatalog.getListing({ color: 'brown' }))!.products));
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent((await mockCatalog.getCollection('all-lenses'))!.title[locale]);
    });
  });

  it('404s an unknown Collection', async () => {
    await expect(open('/vi/collection/ghost')).rejects.toThrow();
  });
});

describe('the quiz card on the product list (spec #365, #374; only the X hides it, spec #526)', () => {
  const labels = getDictionary('vi').quiz;
  const card = () => screen.queryByRole('heading', { level: 2, name: labels.title })?.closest('section') ?? null;

  beforeEach(() => {
    clearQuizClosed();
    document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0`;
    push.mockClear();
    refresh.mockClear();
  });

  /** The tiles of the list's grid, in order: each lens by its product page, the card as "quiz". */
  const tiles = () => [...card()!.parentElement!.parentElement!.children].map((tile) =>
    tile.contains(card()) ? 'quiz' : tile.querySelector('a[href*="/product/"]')!.getAttribute('href')!.split('/product/')[1]);

  it('takes the fourth tile of the grid, after three lenses', async () => {
    await open('/vi/collection/all-lenses');
    const grid = card()!.parentElement!.parentElement!;
    const tiles = [...grid.children];
    expect(tiles.indexOf(card()!.parentElement!)).toBe(3);
    expect(tiles).toHaveLength(LISTING_PAGE_SIZE + 1);
  });

  // A list of each size: the first page of the real read, cut to it.
  it.each([1, 2, 3, 4, 5, 8])('with %i lenses on the page it is the fourth tile, or the last one when there are fewer', async (count) => {
    const answer = (await mockCatalog.getListing())!;
    const products = answer.products.slice(0, count);
    const read = vi.spyOn(mockCatalog, 'getListing').mockResolvedValue({ ...answer, products, total: count });
    await open('/vi/collection/all-lenses');
    read.mockRestore();
    const slugs = products.map((p) => p.slug);
    expect(tiles()).toEqual([...slugs.slice(0, 3), 'quiz', ...slugs.slice(3)]);
  });

  it('leaves a list with no lens to its empty state', async () => {
    await open('/vi/collection/all-lenses?color=vivid&price=over-500k');
    expect(screen.getByText(getDictionary('vi').collection.noResults)).toBeInTheDocument();
    expect(card()).toBeNull();
  });

  it('writes the three answers to the address in place of the filters on; their chips show and the card is back at its first question', async () => {
    const user = userEvent.setup();
    await open('/vi/collection/all-lenses?occasion=party&sort=newest');
    const picks = [quiz.questions[0].options[0], quiz.questions[1].options[0], quiz.questions[2].options[1]];
    for (const option of picks) await user.click(within(card()!).getByRole('button', { name: option.label.vi }));
    const first = () => within(card()!).getByRole('group', { name: quiz.questions[0].prompt.vi });
    // Before the new list arrives, with the focus on it: the answer pressed is gone.
    expect(first()).toHaveFocus();
    const address = lastNavigation(push);
    expect(address).toBe('/vi/collection/all-lenses?sort=newest&color=brown%2Cblack&replacement=monthly');

    await open(address);
    const dict = getDictionary('vi');
    for (const name of ['Nâu', 'Đen', '1 tháng']) {
      expect(screen.getByRole('button', { name: fill(dict.collection.removeFilter, { name }) })).toBeInTheDocument();
    }
    expect(screen.queryByRole('button', { name: fill(dict.collection.removeFilter, { name: 'Dự tiệc' }) })).not.toBeInTheDocument();
    expect(first()).toBeInTheDocument();
  });

  it.each([['guest', false], ['member', true]])('closes with its X, and the server leaves it out until the mark goes (%s)', async (_, member) => {
    const user = userEvent.setup();
    if (member) document.cookie = `${SESSION_COOKIE}=signed; path=/`;
    await open('/vi/collection/all-lenses');
    const written = vi.spyOn(document, 'cookie', 'set');
    await user.click(screen.getByRole('button', { name: labels.close }));
    // The card stays until the list without it arrives (answer 22).
    expect(card()).not.toBeNull();
    expect(refresh).toHaveBeenCalledOnce();
    expect(written.mock.calls.map(([cookie]) => cookie).filter((cookie) => cookie.startsWith(QUIZ_CLOSED_COOKIE))).toEqual([expect.stringMatching(member ? /; max-age=\d+$/ : /^(?!.*(max-age|expires))/i)]);
    written.mockRestore();
    await open('/vi/collection/all-lenses?sort=price-asc');
    expect(card()).toBeNull();
    // What a sign-in does (the auth routes' test), and the end of the browser for a guest.
    clearQuizClosed();
    await open('/vi/collection/all-lenses?sort=price-asc');
    expect(card()).not.toBeNull();
  });

  it('closes with its X without a connection, and asks for nothing: a failed refresh would load the page anew', async () => {
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await open('/vi/collection/all-lenses');
    await userEvent.click(screen.getByRole('button', { name: labels.close }));
    online.mockRestore();
    expect(card()).toBeNull();
    expect(await shownNames()).toHaveLength(LISTING_PAGE_SIZE);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('is absent from the server’s own HTML once closed', async () => {
    const html = async () => renderToString(await CollectionPage({
      params: Promise.resolve({ locale: 'vi', slug: 'all-lenses' }), searchParams: Promise.resolve({}),
    }));
    expect(await html()).toContain(labels.title);
    markQuizClosed(false);
    expect(await html()).not.toContain(labels.title);
  });

  it('is not sent with the page once closed, its questions included', async () => {
    const holdsCard = (node: unknown): boolean => (Array.isArray(node)
      ? node.some(holdsCard)
      : isValidElement<object>(node) && (node.type === ListingQuizCard || Object.values(node.props).some(holdsCard)));
    expect(holdsCard(await drawn('/vi/collection/all-lenses', 'vi'))).toBe(true);
    markQuizClosed(false);
    expect(holdsCard(await drawn('/vi/collection/all-lenses', 'vi'))).toBe(false);
  });

  it('shows with two filter groups on', async () => {
    await open('/vi/collection/all-lenses?color=brown&replacement=daily');
    expect(card()).not.toBeNull();
  });

  it('shows with under six lenses', async () => {
    // Walked from the read: the first option that leaves the list between one and five lenses.
    const { groups } = (await mockCatalog.getListing())!;
    const narrow = await (async () => {
      for (const group of groups) {
        for (const option of group.options) {
          const total = (await mockCatalog.getListing({ [group.id]: option.id }))!.total;
          if (total > 0 && total < 6) return `${group.id}=${option.id}`;
        }
      }
      throw new Error('no option leaves the list under six lenses');
    })();
    await open(`/vi/collection/all-lenses?${narrow}`);
    expect(card()).not.toBeNull();
  });
});

describe('the list’s size, three rows on desktop (spec #526, answer 22)', () => {
  const dict = getDictionary('vi');
  const mixes = [true, false].flatMap((desktop) => [false, true].flatMap((filtersHidden) => [false, true].map((quizClosed) => ({ desktop, filtersHidden, quizClosed }))));
  const named = (marks: ListingMarks) => [Object.entries(marks).filter(([, on]) => on).map(([mark]) => mark).join(' + ') || 'none', marks] as const;

  const wear = (marks: ListingMarks) => {
    markDesktop(marks.desktop);
    markFiltersHidden(marks.filtersHidden);
    if (marks.quizClosed) markQuizClosed(false);
    else clearQuizClosed();
  };

  /** The page's HTML as the server sends it, before any script runs. */
  async function firstHtml(sp: SearchParams = {}) {
    const root = document.createElement('div');
    root.innerHTML = renderToString(await CollectionPage({
      params: Promise.resolve({ locale: 'vi', slug: 'all-lenses' }), searchParams: Promise.resolve(sp),
    }));
    return {
      lenses: [...root.querySelectorAll('a[aria-hidden="true"][href*="/product/"]')].map((a) => a.getAttribute('href')!.split('/product/')[1]),
      pages: Math.max(...[...root.querySelectorAll(`nav[aria-label="${dict.collection.pagination.label}"] a`)].map((a) => Number(a.textContent)).filter(Boolean)),
      column: root.querySelector('aside') !== null,
      filters: root.querySelector('[data-filters]')!.getAttribute('data-filters'),
      card: root.textContent!.includes(dict.quiz.title),
    };
  }

  beforeEach(() => {
    cleanup();
    vi.restoreAllMocks();
    search = '';
    pathname = '/vi/collection/all-lenses';
    wear({ desktop: false, filtersHidden: false, quizClosed: false });
    for (const router of [push, replace, refresh]) router.mockReset();
  });

  it.each(mixes.map(named))('is right in the first HTML: %s', async (_, marks) => {
    wear(marks);
    const size = listingSize(marks);
    const { products, total } = (await mockCatalog.getListing({ size }))!;
    expect(await firstHtml()).toEqual({
      lenses: gridNames(products), pages: Math.ceil(total / size), column: !marks.filtersHidden,
      filters: marks.filtersHidden ? 'hidden' : 'shown', card: !marks.quizClosed,
    });
    expect(products).toHaveLength(size);
  });

  it('takes no size from the address', async () => {
    wear({ desktop: true, filtersHidden: true, quizClosed: true });
    expect((await firstHtml({ size: '9' })).lenses).toHaveLength(12);
  });

  it('asks for nothing on arrival when the marks are right, and keeps the width’s mark up to date', async () => {
    const turn = atWidth(true);
    await open('/vi/collection/all-lenses');
    expect(browserMarks().desktop).toBe(true);
    turn();
    expect(browserMarks().desktop).toBe(false);
    // 8 lenses at both widths while the card and the filters show.
    expect(refresh).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it('hides and shows the filters by the server: the list on screen stays, and the answer has the new size', async () => {
    const user = userEvent.setup();
    atWidth(true);
    markDesktop(true);
    await open('/vi/collection/all-lenses');
    await user.click(screen.getByRole('button', { name: dict.filters.hide }));
    expect(browserMarks().filtersHidden).toBe(true);
    expect(refresh).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: dict.filters.hide, expanded: true })).toBeInTheDocument();
    expect(await shownNames()).toHaveLength(8);

    await open('/vi/collection/all-lenses');
    expect(await shownNames()).toHaveLength(11);
    await user.click(screen.getByRole('button', { name: dict.filters.show, expanded: false }));
    expect(browserMarks().filtersHidden).toBe(false);
    // Page 1 is page 1 at every size: the address is left alone.
    expect(replace).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it('moves to the page that holds the first lens of the page shown, the last page too, without a history entry', async () => {
    const user = userEvent.setup();
    atWidth(true);
    markDesktop(true);
    const last = Math.ceil((await mockCatalog.getListing())!.total / 8);
    // `99` is answered with the last page, so that is the page the shopper is on.
    for (const [asked, page] of [[3, 3], [last, last], [99, last]]) {
      markFiltersHidden(false);
      replace.mockClear();
      await open(`/vi/collection/all-lenses?sort=price-asc&page=${asked}`);
      const [first] = await shownNames();
      await user.click(screen.getByRole('button', { name: dict.filters.hide }));
      expect(replace).toHaveBeenCalledOnce();
      expect(replace.mock.lastCall![1]).toEqual({ scroll: false });
      const moved = lastNavigation(replace);
      expect(moved).toBe(`/vi/collection/all-lenses?sort=price-asc&page=${Math.floor(((page - 1) * 8) / 11) + 1}`);
      await open(moved);
      expect(await shownNames()).toContain(first);
    }
    expect(push).not.toHaveBeenCalled();
  });

  it('asks again when the width turns, or was wrong on arrival, once the size depends on it', async () => {
    markFiltersHidden(true);
    // The mark says phone; the screen is a desktop.
    const turn = atWidth(true);
    await open('/vi/collection/all-lenses');
    expect(refresh).toHaveBeenCalledOnce();
    await open('/vi/collection/all-lenses');
    expect(await shownNames()).toHaveLength(11);
    refresh.mockClear();
    turn();
    expect(browserMarks().desktop).toBe(false);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('without a connection hides the column over the lenses on screen, and asks once there is one', async () => {
    atWidth(true);
    markDesktop(true);
    await open('/vi/collection/all-lenses?page=2');
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await userEvent.click(screen.getByRole('button', { name: dict.filters.hide }));
    expect(screen.getByRole('button', { name: dict.filters.show, expanded: false })).toBeInTheDocument();
    expect(await shownNames()).toHaveLength(8);
    expect(refresh).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    online.mockReturnValue(true);
    window.dispatchEvent(new Event('online'));
    expect(refresh).toHaveBeenCalledOnce();
    expect(lastNavigation(replace)).toBe('/vi/collection/all-lenses');
  });

  it('with cookies blocked the presses still work, over the lenses on screen, and outlive the server’s answers', async () => {
    atWidth(true);
    vi.spyOn(document, 'cookie', 'get').mockReturnValue('');
    const { answer } = await open('/vi/collection/all-lenses');
    await userEvent.click(screen.getByRole('button', { name: dict.quiz.close }));
    await userEvent.click(screen.getByRole('button', { name: dict.filters.hide }));
    // What a sort brings: the page again, drawn from no marks.
    await answer();
    expect(screen.queryByRole('heading', { name: dict.quiz.title })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: dict.filters.show, expanded: false }));
    expect(screen.getByRole('button', { name: dict.filters.hide, expanded: true })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: dict.quiz.title })).toBeNull();
    expect(refresh).not.toHaveBeenCalled();
  });

  it('keeps a filter picked just before the press: its list lands first, on its own page', async () => {
    const user = userEvent.setup();
    atWidth(true);
    markDesktop(true);
    await open('/vi/collection/all-lenses?page=3');
    await user.click(within(screen.getByRole('complementary')).getByRole('button', { name: 'Nâu' }));
    expect(lastNavigation(push)).toBe('/vi/collection/all-lenses?color=brown');
    // The router is a stand-in, so the filter's list stays on its way.
    await user.click(screen.getByRole('button', { name: dict.filters.hide }));
    expect(refresh).toHaveBeenCalledOnce();
    expect(replace).not.toHaveBeenCalled();
    // The next list starts with nothing on its way.
    markFiltersHidden(false);
    await open('/vi/collection/all-lenses?page=3');
    await user.click(screen.getByRole('button', { name: dict.filters.hide }));
    expect(replace).toHaveBeenCalledOnce();
  });

  // A view keeps the page, so the page moves with it (538-3); a filter starts at page 1 by itself.
  it('keeps a view picked just before the press, on the page that holds the first lens shown', async () => {
    atWidth(true);
    markDesktop(true);
    await open('/vi/collection/all-lenses?page=3');
    const face = within(screen.getByRole('group', { name: dict.collection.imageView })).getByRole('button', { name: new RegExp(`^${dict.collection.views.face}$`) });
    await userEvent.click(face);
    expect(lastNavigation(replace)).toBe('/vi/collection/all-lenses?page=3&view=face');
    await userEvent.click(screen.getByRole('button', { name: dict.filters.hide }));
    // Page 3 at 8 starts at the 17th lens, which page 2 holds at 11.
    expect(lastNavigation(replace)).toBe('/vi/collection/all-lenses?view=face&page=2');
    expect(push).not.toHaveBeenCalled();
  });

  // Another window's width, or cookies cleared while the list is open (538-2).
  it.each([['of a phone-wide window', () => markDesktop(false)], ['gone', () => { document.cookie = `${DESKTOP_COOKIE}=; path=/; max-age=0`; }]])('a press marks this window’s width first, when the mark is %s', async (_, spoil) => {
    atWidth(true);
    await open('/vi/collection/all-lenses');
    spoil();
    await userEvent.click(screen.getByRole('button', { name: dict.filters.hide }));
    expect(browserMarks()).toEqual({ desktop: true, filtersHidden: true, quizClosed: false });
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('counts the page from the size it was served at', async () => {
    atWidth(true);
    wear({ desktop: true, filtersHidden: true, quizClosed: true });
    await open('/vi/collection/all-lenses?page=2');
    // Page 2 at 12 starts at the 13th lens, which page 2 holds at 9; counted from 8 it would be page 1.
    await userEvent.click(screen.getByRole('button', { name: dict.filters.show }));
    expect(refresh).toHaveBeenCalledOnce();
    expect(replace).not.toHaveBeenCalled();
  });

  // The router is a stand-in, so nothing asked for lands: every choice after the first is made while the first is on its way (B2).
  describe('a choice made before the last one has landed keeps both', () => {
    const LIST = '/vi/collection/all-lenses';
    const column = () => within(screen.getByRole('complementary'));
    const pick = async (combobox: HTMLElement, name: string) => {
      await userEvent.click(combobox);
      await userEvent.click(await screen.findByRole('option', { name }));
    };
    const pickPower = (eye: 'leftEye' | 'rightEye', name: string) => pick(column().getByRole('combobox', { name: dict.rx[eye] }), name);
    const pickSort = () => pick(screen.getAllByRole('combobox', { name: dict.filters.sort })[0], dict.filters.sorts['price-asc']);
    const colour = (name: string) => userEvent.click(column().getByRole('button', { name }));
    const view = () => userEvent.click(within(screen.getByRole('group', { name: dict.collection.imageView })).getByRole('button', { name: new RegExp(`^${dict.collection.views.face}$`) }));
    const isDimmed = () => 'listAsked' in document.documentElement.dataset;
    beforeEach(() => {
      atWidth(true);
      markDesktop(true);
      useSessionStore.setState({ user: null, status: 'anonymous' });
      useGuestRxStore.setState({ rx: null, loaded: true });
    });
    afterEach(() => {
      localStorage.removeItem(GUEST_RX_KEY);
      useGuestRxStore.setState({ rx: null });
      useSessionStore.setState({ status: 'unknown' });
    });
    /** A Default Rx saved on this device, which is read only once `isRead`. */
    const savedPower = () => {
      localStorage.setItem(GUEST_RX_KEY, JSON.stringify({ left: -1, right: -1 }));
      useSessionStore.setState({ status: 'unknown' });
    };
    const isRead = () => act(() => useSessionStore.setState({ status: 'anonymous' }));

    it('one eye’s power, then the other’s, in the address and in the saved power', async () => {
      await open(LIST);
      await pickPower('leftEye', '2.0');
      await pickPower('rightEye', '3.0');
      expect(lastNavigation(push)).toBe(`${LIST}?rx=-2%2C-3`);
      expect(useGuestRxStore.getState().rx).toEqual({ left: -2, right: -3 });
    });

    it('two filters, then a sort', async () => {
      await open(LIST);
      await colour('Nâu');
      await colour('Xám');
      await pickSort();
      expect(lastNavigation(push)).toBe(`${LIST}?color=brown%2Cgray&sort=price-asc`);
    });

    it('a power in the page’s box, its X, then a sort', async () => {
      await open(LIST);
      const close = screen.getByRole('button', { name: dict.filters.sidebar.yourRx.close });
      await pick(within(close.closest('section')!).getByRole('combobox', { name: dict.rx.leftEye }), '2.0');
      await userEvent.click(close);
      await pickSort();
      expect(lastNavigation(push)).toBe(`${LIST}?rx=-2%2C0&sort=price-asc`);
      pageBoxHidden.set(false);
    });

    it.each(['', '?color=brown'])('a second press on the same option asks for the same, and does not take it back (%s)', async (query) => {
      await open(LIST + query);
      await colour('Nâu');
      const first = lastNavigation(push);
      await colour('Nâu');
      expect(lastNavigation(push)).toBe(first);
    });

    it('"Xoá lọc" takes off the filter on its way too, and keeps the sort on its way', async () => {
      await open(`${LIST}?color=brown`);
      await colour('Xám');
      await pickSort();
      await userEvent.click(screen.getByRole('button', { name: dict.filters.clearFilters }));
      expect(lastNavigation(push)).toBe(`${LIST}?sort=price-asc`);
    });

    it('a filter, then a picture view: the filter’s list stays dimmed and is still a step for Back', async () => {
      await open(LIST);
      await colour('Nâu');
      await view();
      expect(lastNavigation(push)).toBe(`${LIST}?color=brown&view=face`);
      expect(replace).not.toHaveBeenCalled();
      expect(isDimmed()).toBe(true);
    });

    it('a picture view, then a filter', async () => {
      await open(LIST);
      await view();
      expect(lastNavigation(replace)).toBe(`${LIST}?view=face`);
      expect(isDimmed()).toBe(false);
      await colour('Nâu');
      expect(lastNavigation(push)).toBe(`${LIST}?view=face&color=brown`);
    });

    it('a sort, then the filter sheet', async () => {
      await open(LIST);
      await pickSort();
      await userEvent.click(screen.getByRole('button', { name: dict.filters.sidebar.title }));
      await userEvent.click(await screen.findByRole('button', { name: dict.filters.apply }));
      expect(lastNavigation(push)).toBe(`${LIST}?sort=price-asc`);
    });

    it('a filter, then a saved power that is ready only now', async () => {
      savedPower();
      useGuestRxStore.setState({ loaded: false });
      await open(LIST);
      await colour('Nâu');
      isRead();
      expect(lastNavigation(push)).toBe(`${LIST}?color=brown&rx=-1%2C-1`);
      expect(replace).not.toHaveBeenCalled();
    });

    it('a power picked before the saved one is ready stays as picked', async () => {
      savedPower();
      useGuestRxStore.setState({ loaded: false });
      await open(LIST);
      await pickPower('leftEye', '2.0');
      const picked = lastNavigation(push);
      isRead();
      expect(lastNavigation(push)).toBe(picked);
      expect(replace).not.toHaveBeenCalled();
    });
  });

  it('a filter that has landed is no longer on its way: the next press moves the page', async () => {
    atWidth(true);
    markDesktop(true);
    const { rerender } = await open('/vi/collection/all-lenses');
    await userEvent.click(within(screen.getByRole('complementary')).getByRole('button', { name: 'Nâu' }));
    rerender(await drawn('/vi/collection/all-lenses?color=brown', 'vi'));
    rerender(await drawn('/vi/collection/all-lenses?color=brown&page=2', 'vi'));
    await userEvent.click(screen.getByRole('button', { name: dict.filters.hide }));
    expect(lastNavigation(replace)).toBe('/vi/collection/all-lenses?color=brown');
  });

  it('"Áp dụng" with nothing changed is no list on its way', async () => {
    atWidth(true);
    markDesktop(true);
    await open('/vi/collection/all-lenses?page=2');
    await userEvent.click(screen.getByRole('button', { name: dict.filters.sidebar.title }));
    await userEvent.click(await screen.findByRole('button', { name: dict.filters.apply }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await userEvent.click(screen.getByRole('button', { name: dict.filters.hide }));
    expect(refresh).toHaveBeenCalledOnce();
    expect(lastNavigation(replace)).toBe('/vi/collection/all-lenses');
  });

  it('a saved power put on as the list arrives is kept, on the page that holds the first lens shown', async () => {
    useSessionStore.setState({ user: null, status: 'anonymous' });
    useGuestRxStore.setState({ rx: { left: -1, right: -1 }, loaded: true });
    // The width's mark says phone, so the list asks for its right size at the same time.
    atWidth(true);
    markFiltersHidden(true);
    await open('/vi/collection/all-lenses?page=3');
    useGuestRxStore.setState({ rx: null });
    useSessionStore.setState({ status: 'unknown' });
    expect(replace.mock.calls.map(([address]) => address)).toEqual(['/vi/collection/all-lenses?page=3&rx=-1%2C-1', '/vi/collection/all-lenses?rx=-1%2C-1&page=2']);
  });

  describe('on arrival, and when Back brings a list drawn from older marks', () => {
    it.each([
      ['the card closed, on a phone', { desktop: false, filtersHidden: false, quizClosed: true }],
      ['the card closed, on desktop', { desktop: true, filtersHidden: false, quizClosed: true }],
      ['the filters hidden, on desktop', { desktop: true, filtersHidden: true, quizClosed: false }],
    ])('asks again: %s', async (_, marks) => {
      atWidth(marks.desktop);
      markDesktop(marks.desktop);
      const older = await drawn('/vi/collection/all-lenses', 'vi');
      wear(marks);
      const { rerender } = await open('/vi/collection/all-lenses');
      expect(refresh).not.toHaveBeenCalled();
      rerender(older);
      expect(refresh).toHaveBeenCalledOnce();
    });

    it('asks again for a list drawn for the other width', async () => {
      wear({ desktop: false, filtersHidden: true, quizClosed: false });
      const older = await drawn('/vi/collection/all-lenses', 'vi');
      atWidth(true);
      markDesktop(true);
      const { rerender } = await open('/vi/collection/all-lenses');
      expect(refresh).not.toHaveBeenCalled();
      rerender(older);
      expect(refresh).toHaveBeenCalledOnce();
    });

    it('asks once: an answer with the same marks asks for nothing', async () => {
      atWidth(true);
      markFiltersHidden(true);
      const page = '/vi/collection/all-lenses';
      const [one, two] = [await drawn(page, 'vi'), await drawn(page, 'vi')];
      const { rerender } = render(one);
      expect(refresh).toHaveBeenCalledOnce();
      rerender(two);
      expect(refresh).toHaveBeenCalledOnce();
    });

    it('asks for nothing without a connection', async () => {
      atWidth(true);
      markFiltersHidden(true);
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
      await open('/vi/collection/all-lenses');
      expect(refresh).not.toHaveBeenCalled();
    });

    // A phone's list with the filters hidden is 8 lenses, and so is a desktop's with both shown: only the column differs.
    it('asks again when the filters’ mark went and the width turned, though the size is the same', async () => {
      const turn = atWidth(false);
      markFiltersHidden(true);
      await open('/vi/collection/all-lenses');
      markFiltersHidden(false);
      turn();
      expect(refresh).toHaveBeenCalledOnce();
    });
  });

  it('a press made without a connection gives way to the answers after it', async () => {
    atWidth(true);
    markDesktop(true);
    const { answer } = await open('/vi/collection/all-lenses');
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await userEvent.click(screen.getByRole('button', { name: dict.filters.hide }));
    online.mockReturnValue(true);
    await answer();
    await userEvent.click(screen.getByRole('button', { name: dict.filters.show }));
    await answer();
    expect(screen.getByRole('button', { name: dict.filters.hide, expanded: true })).toBeInTheDocument();
  });

  it('stops listening to the width once the list is left', async () => {
    const turn = atWidth(true);
    const { unmount } = await open('/vi/collection/all-lenses');
    unmount();
    turn();
    expect(browserMarks().desktop).toBe(true);
  });

  // The router is a stand-in that answers at once: here its refresh suspends in the press's transition, as the real one does.
  describe('while the answer is on its way', () => {
    const hide = () => screen.getByRole('button', { name: dict.filters.hide });
    const close = () => screen.getByRole('button', { name: dict.quiz.close });

    // In React's own `act`: after a `userEvent` press an answer that lands is never drawn here.
    const press = (control: HTMLElement) => act(async () => control.click());

    /** The list with a refresh that stays under way until `land`. */
    async function openHeld(address: string) {
      let hold!: (answer: Promise<void>) => void;
      let land!: () => void;
      function Answer() {
        const [answer, setAnswer] = useState<Promise<void> | null>(null);
        hold = setAnswer;
        if (answer) use(answer);
        return null;
      }
      atWidth(true);
      markDesktop(true);
      refresh.mockImplementation(() => hold(new Promise<void>((resolve) => { land = resolve; })));
      cleanup();
      render(<><Suspense><Answer /></Suspense>{await drawn(address, 'vi')}</>);
      return { land: () => act(async () => land()) };
    }

    it('the pressed control is busy and takes no second press; the other works, by a move of its own', async () => {
      const { land } = await openHeld('/vi/collection/all-lenses');
      await press(hide());
      expect(hide()).toHaveAttribute('aria-busy', 'true');
      expect(close()).toHaveAttribute('aria-busy', 'false');
      const written = vi.spyOn(document, 'cookie', 'set');
      await press(hide());
      expect(written).not.toHaveBeenCalled();
      expect(replace).not.toHaveBeenCalled();
      await press(close());
      expect(browserMarks().quizClosed).toBe(true);
      expect(close()).toHaveAttribute('aria-busy', 'true');
      // Page 1 is page 1 at every size, but the ask on its way may be moving it.
      expect(refresh).toHaveBeenCalledOnce();
      expect(replace).toHaveBeenCalledOnce();
      await land();
      await waitFor(() => expect(close()).toHaveAttribute('aria-busy', 'false'));
      expect(hide()).toHaveAttribute('aria-busy', 'false');
    });

    it('with a filter on its way too, the second press waits for its list', async () => {
      await openHeld('/vi/collection/all-lenses');
      await press(hide());
      await press(within(screen.getByRole('complementary')).getByRole('button', { name: 'Nâu' }));
      await press(close());
      expect(refresh).toHaveBeenCalledTimes(2);
      expect(replace).not.toHaveBeenCalled();
    });
  });
});
