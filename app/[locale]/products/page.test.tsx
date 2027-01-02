import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import ProductsHomePage from './page';
import CollectionPage from '../collection/[slug]/page';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { discovery } from '@/lib/api/resources/discovery';
import { editorial } from '@/lib/api/resources/editorial';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { catalog } from '@/lib/api/resources/catalog';
import { cardImage } from '@/lib/products/plp-card';
import userEvent from '@testing-library/user-event';

let search = '';
const push = vi.fn();
vi.mock('next/headers', () => import('@/tests/browser-cookies'));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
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
const BANNER = HOME.returnsBanner;
if (!BANNER) throw new Error('the mock Products Home read carries a returns banner');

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

  it.each(locales)('has one main heading, the page\'s name in the menu (%s)', async (locale) => {
    await openHome(locale);
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([getDictionary(locale).nav.products]);
  });

  it.each(locales)('opens the page each hero slide advertises (%s)', async (locale) => {
    const home = await discovery.getProductsHome();
    await openHome(locale);
    for (const slide of home.heroSlides) {
      expect(screen.getByRole('link', { name: slide.picture.alt[locale] })).toHaveAttribute('href', `/${locale}${slide.href}`);
    }
  });

  it.each(locales)('announces the hero and the featured lens as carousels, in the page\'s language (%s)', async (locale) => {
    const { common, home } = getDictionary(locale);
    await openHome(locale);
    for (const [name, slides] of [
      [home.hero.title, HOME.heroSlides.map((_, i, all) => `${i + 1}/${all.length}`)],
      [home.featured.title, HOME.featuredLenses.map((lens) => lens.product.name)],
    ] as const) {
      const region = screen.getByRole('region', { name });
      expect(region).toHaveAttribute('aria-roledescription', common.carousel);
      const groups = within(region).getAllByRole('group');
      expect(groups.map((slide) => slide.getAttribute('aria-label'))).toEqual(slides);
      for (const slide of groups) expect(slide).toHaveAttribute('aria-roledescription', common.slide);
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
    ['vibes', () => getDictionary('vi').home.vibes.title],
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

  it('draws no arrows and no dots for one campaign or one featured lens', async () => {
    const home = await discovery.getProductsHome();
    vi.spyOn(discovery, 'getProductsHome').mockResolvedValue({ ...home, heroSlides: home.heroSlides.slice(0, 1), featuredLenses: home.featuredLenses.slice(0, 1) });
    await openHome();
    const { hero, featured } = getDictionary('vi').home;
    for (const { title } of [hero, featured]) {
      const region = screen.getByRole('region', { name: title });
      expect(within(region).getByRole('link')).toBeInTheDocument();
      expect(within(region).queryAllByRole('button')).toEqual([]);
    }
  });

  it('leaves the hero out with no slide', async () => {
    const home = await discovery.getProductsHome();
    vi.spyOn(discovery, 'getProductsHome').mockResolvedValue({ ...home, heroSlides: [] });
    await openHome('vi');
    for (const slide of home.heroSlides) expect(screen.queryByRole('link', { name: slide.picture.alt.vi })).not.toBeInTheDocument();
  });

  it('leaves the returns banner out when the read carries none', async () => {
    const { returnsBanner: _banner, ...home } = await discovery.getProductsHome();
    vi.spyOn(discovery, 'getProductsHome').mockResolvedValue(home);
    await openHome('vi');
    expect(screen.queryByRole('img', { name: BANNER.alt.vi })).not.toBeInTheDocument();
  });
});

/** The src next/image was given, out of its optimiser address. */
const srcOf = (img: Element) => {
  const src = img.getAttribute('src') ?? '';
  return src.startsWith('/_next/image') ? new URL(src, 'https://x').searchParams.get('url')! : src;
};
const imgSrcs = (scope: Element) => [...scope.querySelectorAll('img')].map(srcOf);

/** A product link lands on that product's page: the page reads the lens by the slug in its address. */
async function expectProductPage(href: string | null, locale: Locale, productId: string) {
  const match = href?.match(new RegExp(`^/${locale}/product/([^/?]+)$`));
  expect(match, href ?? 'no href').not.toBeNull();
  expect((await catalog.getProductBySlug(match![1]))?.id).toBe(productId);
}

describe('Products Home (spec #365, #372)', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each(locales)('shows the drawn sections in the drawn order, and nothing else (%s)', async (locale) => {
    const dict = getDictionary(locale);
    await openHome(locale);
    const marks = [
      ['hero carousel', screen.getByRole('link', { name: HOME.heroSlides[0].picture.alt[locale] })],
      ['Đổi lens, đổi vibe', screen.getByRole('heading', { level: 2, name: dict.home.vibes.title })],
      ['Lens cho từng khoảnh khắc', screen.getByRole('heading', { level: 2, name: dict.home.moments.title })],
      ['Lens cho mọi make-up look', screen.getByRole('heading', { level: 2, name: dict.home.makeup.title })],
      ['featured lens carousel', screen.getByRole('region', { name: getDictionary(locale).home.featured.title })],
      ['quiz', screen.getByRole('heading', { level: 2, name: dict.quiz.title })],
      ['Bạn đang tìm lens...', screen.getByRole('heading', { level: 2, name: dict.home.shopByFilter.title })],
      ['VIVIMOON TV', screen.getByRole('heading', { level: 2, name: dict.home.tv.title })],
      ['returns banner', screen.getByRole('img', { name: BANNER.alt[locale] })],
    ] as const;
    for (let i = 1; i < marks.length; i++) {
      const [before, a] = marks[i - 1];
      const [after, b] = marks[i];
      expect(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING, `${before} before ${after}`).toBeTruthy();
    }
    // The page's section headings are these and no more: no Kiến thức, trust badges or brand story.
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      dict.home.vibes.title, dict.home.moments.title, dict.home.makeup.title, ...HOME.featuredLenses.map((f) => f.product.name),
      dict.quiz.title, dict.home.shopByFilter.title, dict.home.tv.title,
    ]);
    expect(screen.queryByText((await editorial.getAbout()).opening.title[0][locale])).not.toBeInTheDocument();
  });

  it.each(locales)('shows each featured lens from the read: eyebrow, name, text, picture and three figures (%s)', async (locale) => {
    await openHome(locale);
    const region = screen.getByRole('region', { name: getDictionary(locale).home.featured.title });
    expect(HOME.featuredLenses.length).toBeGreaterThan(1);
    for (const lens of HOME.featuredLenses) {
      const slide = within(region).getByRole('group', { name: lens.product.name });
      expect(within(slide).getByText(lens.eyebrow[locale])).toBeInTheDocument();
      expect(within(slide).getByRole('heading', { name: lens.product.name })).toBeInTheDocument();
      expect(within(slide).getByText(lens.text[locale])).toBeInTheDocument();
      expect(imgSrcs(slide)).toEqual([lens.image, lens.lensImage]);
      expect(lens.specs).toHaveLength(3);
      for (const spec of lens.specs) {
        const figure = within(slide).getByText(spec.label[locale]).parentElement!;
        expect(figure).toHaveTextContent(spec.value);
      }
    }
    // Arrows and one dot per lens move between them (driven in the FeaturedLensCarousel stories). Each slide draws the dots; only those of the one in view can be reached.
    const dict = getDictionary(locale);
    expect(within(region).getByRole('button', { name: dict.common.previousSlide })).toBeInTheDocument();
    expect(within(region).getByRole('button', { name: dict.common.nextSlide })).toBeInTheDocument();
    const dots = within(region).getAllByRole('button', { name: new RegExp(`^${fill(dict.common.goToSlide, { n: '\\d' })}$`) });
    expect(dots.filter((dot) => !dot.closest('[inert]'))).toHaveLength(HOME.featuredLenses.length);
  });

  it('draws no lens and no empty box over the key visual of a featured lens without a lens picture', async () => {
    const home = await discovery.getProductsHome();
    const [first, second] = home.featuredLenses;
    vi.spyOn(discovery, 'getProductsHome').mockResolvedValue({ ...home, featuredLenses: [{ ...first, lensImage: undefined }, second] });
    await openHome();
    const region = screen.getByRole('region', { name: getDictionary('vi').home.featured.title });
    const [without, withLens] = home.featuredLenses.map((lens) => within(region).getByRole('group', { name: lens.product.name }));
    expect(imgSrcs(without)).toEqual([first.image]);
    // Nothing stands between the key visual and the card of figures.
    expect(without.querySelector('dl')!.previousElementSibling).toContainElement(without.querySelector('img'));
    expect(imgSrcs(withLens)).toEqual([second.image, second.lensImage]);
  });

  it.each(locales)('opens each featured lens’s product page from "XEM CHI TIẾT LENS" (%s)', async (locale) => {
    const dict = getDictionary(locale);
    await openHome(locale);
    const links = screen.getAllByRole('link', { name: dict.home.featured.cta });
    expect(links).toHaveLength(HOME.featuredLenses.length);
    for (const [i, lens] of HOME.featuredLenses.entries()) await expectProductPage(links[i].getAttribute('href'), locale, lens.product.id);
  });

  it.each(locales)('plays a VIVIMOON TV clip inside its card when play is pressed (%s)', async (locale) => {
    const dict = getDictionary(locale);
    await openHome(locale);
    const tv = section(dict.home.tv.title);
    const withVideo = HOME.tvItems.filter((item) => item.video);
    expect(withVideo.length).toBeGreaterThan(0);
    expect(tv.querySelector('video')).toBeNull();
    for (const item of withVideo) {
      const card = within(tv).getByRole('group', { name: item.product.name });
      fireEvent.click(within(card).getByRole('button', { name: fill(dict.home.tv.play, { name: item.product.name }) }));
      const video = card.querySelector('video')!;
      expect(video, item.id).not.toBeNull();
      expect(video.getAttribute('src')).toBe(item.video);
      expect(video.autoplay).toBe(true);
    }
  });

  it.each(locales)('shows a clip with no video as its poster, with no play control (%s)', async (locale) => {
    const dict = getDictionary(locale);
    const [first, ...rest] = HOME.tvItems;
    vi.spyOn(discovery, 'getProductsHome').mockResolvedValue({ ...HOME, tvItems: [{ ...first, video: undefined }, ...rest] });
    await openHome(locale);
    const card = within(section(dict.home.tv.title)).getByRole('group', { name: first.product.name });
    expect(within(card).queryByRole('button')).not.toBeInTheDocument();
    expect(imgSrcs(card)).toContain(first.poster);
  });

  it.each(locales)('shows the strip under each clip — lens picture, name, tags — and opens the product page (%s)', async (locale) => {
    const dict = getDictionary(locale);
    await openHome(locale);
    const tv = section(dict.home.tv.title);
    for (const item of HOME.tvItems) {
      const card = within(tv).getByRole('group', { name: item.product.name });
      const strip = within(card).getByRole('link', { name: new RegExp(item.product.name) });
      expect(imgSrcs(strip)).toContain(cardImage(item.product, 'eye'));
      for (const tag of item.tags) expect(strip).toHaveTextContent(tag.label[locale]);
      await expectProductPage(strip.getAttribute('href'), locale, item.product.id);
    }
  });

  it.each(locales)('shows the returns banner as the read’s picture, not a link (%s)', async (locale) => {
    await openHome(locale);
    const banner = screen.getByRole('img', { name: BANNER.alt[locale] });
    expect(srcOf(banner)).toBe(BANNER.src);
    expect(banner.closest('a')).toBeNull();
  });

  describe.each(locales)('in %s', (locale) => {
    it.each([
      ['featuredLenses', () => getDictionary(locale).home.featured.title],
      ['tvItems', () => getDictionary(locale).home.tv.title],
    ] as const)('leaves the %s section out whole when the read returns none', async (key, name) => {
      vi.spyOn(discovery, 'getProductsHome').mockResolvedValue({ ...HOME, [key]: [] });
      await openHome(locale);
      expect(screen.queryByRole('region', { name: name() })).not.toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: name() })).not.toBeInTheDocument();
    });
  });
});

describe('the quiz on Products Home (spec #365, #374)', () => {
  it.each(locales)('opens the product list with the three answers’ filters on, where their chips show (%s)', async (locale) => {
    const dict = getDictionary(locale);
    const user = userEvent.setup();
    const quiz = await discovery.getQuizDefinition();
    await openHome(locale);
    const card = section(dict.quiz.title);
    const picks = [quiz.questions[0].options[1], quiz.questions[1].options[1], quiz.questions[2].options[0]];
    for (const option of picks) await user.click(within(card).getByRole('button', { name: option.label[locale] }));
    const href = push.mock.lastCall![0] as string;
    expect(href).toBe(`/${locale}/collection/all-lenses?color=gray&replacement=daily`);

    await follow(href, locale);
    const { groups } = (await mockCatalog.getListing())!;
    for (const { group, option } of picks.flatMap((o) => o.filters)) {
      const label = groups.find((g) => g.id === group)!.options.find((o) => o.id === option)!.label[locale];
      expect(screen.getByRole('button', { name: fill(dict.collection.removeFilter, { name: label }) })).toBeInTheDocument();
    }
  });
});
