import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import ProductsHomePage from './page';
import CollectionPage from '../collection/[slug]/page';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { discovery } from '@/lib/api/resources/discovery';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';

let search = '';
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/vi/products',
  useSearchParams: () => new URLSearchParams(search),
}));

async function openHome(locale: Locale = 'vi') {
  cleanup();
  return render(await ProductsHomePage({ params: Promise.resolve({ locale }) }));
}

/** Follows a link through the product list's own page, as a shopper landing on it would. */
async function follow(href: string, locale: Locale) {
  cleanup();
  const url = new URL(href, 'https://vivimoon.test');
  search = url.search;
  render(await CollectionPage({
    params: Promise.resolve({ locale, slug: url.pathname.split('/collection/')[1] }),
    searchParams: Promise.resolve(Object.fromEntries(url.searchParams)),
  }));
}

/** The read, walked to name each tile's test. */
const HOME = await discovery.getProductsHome();

const section = (name: string) => screen.getByRole('heading', { level: 2, name }).closest('section')!;

/** A tile is the link whose text begins with its label; a duration tile sets its number apart, so spaces are ignored. */
const bare = (text: string) => text.replace(/\s/g, '');
const tileLink = (scope: HTMLElement, label: string) =>
  within(scope).getAllByRole('link').find((a) => bare(a.textContent ?? '').startsWith(bare(label)))!;

describe('Products Home (spec #365, #370)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    search = '';
  });

  it.each(locales)('opens the page each hero slide advertises (%s)', async (locale) => {
    const home = await discovery.getProductsHome();
    await openHome(locale);
    for (const slide of home.heroSlides) {
      expect(screen.getByRole('link', { name: slide.picture.alt[locale] })).toHaveAttribute('href', `/${locale}${slide.href}`);
    }
  });

  /** Walked from the read: each tile lands on the list with its option on and its chip showing. */
  describe.each(locales)('in %s', (locale) => {
    const dict = getDictionary(locale);
    const tiles = [
      ...HOME.occasions.map((tile) => ({ tile, title: dict.home.moments.title })),
      ...HOME.makeupLooks.map((tile) => ({ tile, title: dict.home.makeup.title })),
      ...[...HOME.colorTiles, ...HOME.durationTiles].map((tile) => ({ tile, title: dict.home.shopByFilter.title })),
    ];
    it.each(tiles.map((t) => [t.tile.id, t] as const))('the %s tile opens the product list with its one filter on, its chip showing', async (_, { tile, title }) => {
      await openHome(locale);
      const href = tileLink(section(title), tile.label[locale]).getAttribute('href')!;
      expect(href).toBe(`/${locale}/collection/all-lenses?${tile.filter.group}=${tile.filter.option}`);
      await follow(href, locale);
      const { groups } = (await mockCatalog.getListing())!;
      const option = groups.find((g) => g.id === tile.filter.group)!.options.find((o) => o.id === tile.filter.option)!;
      expect(screen.getByRole('button', { name: fill(dict.collection.removeFilter, { name: option.label[locale] }) })).toBeInTheDocument();
    });
  });

  it.each(locales)('shows each colour and duration tile’s count, and its lens pictures (%s)', async (locale) => {
    const dict = getDictionary(locale);
    const home = await discovery.getProductsHome();
    await openHome(locale);
    const scope = section(dict.home.shopByFilter.title);
    for (const tile of [...home.colorTiles, ...home.durationTiles]) {
      const link = tileLink(scope, tile.label[locale]);
      expect(link, tile.id).toHaveTextContent(fillCount(dict.home.shopByFilter.count, tile.count, locale));
      expect(link.querySelectorAll('img')).toHaveLength(tile.images.length);
    }
  });

  it.each(locales)('labels the clear colour tile as the read does, "Không màu", and it opens the list with "Trong suốt" on (%s)', async (locale) => {
    const dict = getDictionary(locale);
    const clear = HOME.colorTiles.find((t) => t.label.vi === 'Không màu')!;
    const { groups } = (await mockCatalog.getListing())!;
    const option = groups.find((g) => g.id === 'color')!.options.find((o) => o.id === clear.filter.option)!;
    expect(option.label.vi).toBe('Trong suốt');
    await openHome(locale);
    const href = tileLink(section(dict.home.shopByFilter.title), clear.label[locale]).getAttribute('href')!;
    await follow(href, locale);
    expect(screen.getByRole('button', { name: fill(dict.collection.removeFilter, { name: option.label[locale] }) })).toBeInTheDocument();
  });

  it.each(locales)('opens the product list unfiltered from every "Xem tất cả" (%s)', async (locale) => {
    const dict = getDictionary(locale);
    await openHome(locale);
    const links = screen.getAllByRole('link', { name: dict.home.viewAll });
    // Occasions and makeup looks draw one per width (one hidden by CSS); "Bạn đang tìm lens..." has one.
    const pictureSections = [HOME.occasions, HOME.makeupLooks].filter((list) => list.length > 0).length;
    expect(links).toHaveLength(2 * pictureSections + 1);
    for (const link of links) expect(link).toHaveAttribute('href', `/${locale}/collection/all-lenses`);
  });

  it.each(locales)('writes the section copy and the tile labels in %s', async (locale) => {
    const dict = getDictionary(locale);
    const home = await discovery.getProductsHome();
    await openHome(locale);
    for (const title of [dict.home.moments.title, dict.home.makeup.title, dict.home.shopByFilter.title]) section(title);
    expect(screen.getByText(dict.home.moments.body)).toBeInTheDocument();
    expect(screen.getByText(dict.home.makeup.body)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: dict.home.shopByFilter.byColor })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: dict.home.shopByFilter.byDuration })).toBeInTheDocument();
    for (const tile of [...home.occasions, ...home.makeupLooks, ...home.colorTiles]) {
      expect(screen.getAllByText(tile.label[locale]).length, tile.id).toBeGreaterThan(0);
    }
    expect(screen.getAllByText(dict.home.seeLenses)).toHaveLength(home.occasions.length + home.makeupLooks.length);
  });

  it.each([
    ['occasions', () => getDictionary('vi').home.moments.title],
    ['makeupLooks', () => getDictionary('vi').home.makeup.title],
  ] as const)('leaves the %s section out whole when the read returns none', async (key, title) => {
    const home = await discovery.getProductsHome();
    vi.spyOn(discovery, 'getProductsHome').mockResolvedValue({ ...home, [key]: [] });
    await openHome('vi');
    expect(screen.queryByRole('heading', { name: title() })).not.toBeInTheDocument();
  });

  it('leaves "Bạn đang tìm lens..." out whole with no colour or duration tile, and a block out without its tiles', async () => {
    const dict = getDictionary('vi');
    const home = await discovery.getProductsHome();
    const spy = vi.spyOn(discovery, 'getProductsHome').mockResolvedValue({ ...home, durationTiles: [] });
    await openHome('vi');
    expect(screen.queryByRole('heading', { name: dict.home.shopByFilter.byDuration })).not.toBeInTheDocument();
    spy.mockResolvedValue({ ...home, colorTiles: [], durationTiles: [] });
    await openHome('vi');
    expect(screen.queryByRole('heading', { name: dict.home.shopByFilter.title })).not.toBeInTheDocument();
  });

  it('leaves the hero out with no slide', async () => {
    const home = await discovery.getProductsHome();
    vi.spyOn(discovery, 'getProductsHome').mockResolvedValue({ ...home, heroSlides: [] });
    await openHome('vi');
    expect(screen.queryByRole('button', { name: getDictionary('vi').common.nextSlide })).not.toBeInTheDocument();
  });
});
