import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProductPage from './page';
import { products, reviews } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales, type Locale } from '@/lib/i18n/config';
import { buyBoxSpecLine } from '@/lib/products/plp-card';
import { formatPrice } from '@/lib/utils/format';
import { fill } from '@/lib/i18n/fill';
import { useCartStore } from '@/features/cart/cart-store';
import { useSessionStore } from '@/features/session/session-store';
import { useAuthStore } from '@/features/auth/auth-store';
import { catalog } from '@/lib/api/resources/catalog';
import { discovery } from '@/lib/api/resources/discovery';
import { returnsBanner } from '@/content/mock/products-home';
import type { Product } from '@/lib/types';

const push = vi.fn();
vi.mock('@/lib/auth/cookie', () => ({ readSessionUserId: async () => null }));
vi.mock('next/navigation', async (orig) => ({
  ...(await orig<typeof import('next/navigation')>()),
  usePathname: () => '/en',
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push, refresh: vi.fn() }),
}));

async function renderProduct(slug: string, locale: Locale = 'en') {
  return render(await ProductPage({ params: Promise.resolve({ locale, slug }) }));
}

const lens = (slug: string) => products.find((p) => p.slug === slug)!;
/** A 6-month lens: it carries the Gift Box. */
const sixMonth = lens('savage-gray');
/** A daily lens with badges, a subtitle and a sold count: it carries no Gift Box. */
const daily = lens('aqua-daily-clear');

beforeEach(() => {
  push.mockReset();
  useCartStore.setState({ lines: [] });
  useSessionStore.setState({ user: null, status: 'anonymous' });
  useAuthStore.setState({ isOpen: false, step: 'sign-in' });
});

/** Spec #384, "The product page: top" (#388). */
describe('the product page top', () => {
  it.each(locales)('leads the crumb from Products Home through the product list to the lens, in %s', async (locale) => {
    const dict = getDictionary(locale);
    await renderProduct(sixMonth.slug, locale);
    const crumb = within(screen.getByRole('navigation', { name: dict.common.breadcrumb }));
    expect(crumb.getByRole('link', { name: dict.nav.products })).toHaveAttribute('href', `/${locale}/products`);
    expect(crumb.getByRole('link', { name: dict.pdp.allLenses })).toHaveAttribute('href', `/${locale}/collection/all-lenses`);
    expect(crumb.getByText(sixMonth.name)).toHaveAttribute('aria-current', 'page');
    // A phone's crumb stops at "Tất cả mẫu lens" (1129:2444): the lens's step is desktop's only.
    expect(crumb.getByText(sixMonth.name).closest('li')).toHaveClass('max-lg:hidden');
  });

  it("shows the lens's own pictures only, one thumbnail each, with no view tabs or tone chips", async () => {
    await renderProduct(sixMonth.slug);
    const main = within(screen.getByTestId('lens-viewer-main')).getByRole('img', { name: sixMonth.name });
    expect(main.getAttribute('src')).toContain(encodeURIComponent(sixMonth.images[0]));
    expect(screen.getAllByRole('button', { name: new RegExp(`^Image \\d: ${sixMonth.name}$`) })).toHaveLength(sixMonth.images.length);
    expect(screen.getByText(`1/${sixMonth.images.length}`)).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: /views/i })).not.toBeInTheDocument();
    // The gallery is the main picture and its thumbnails: no tone chips (the tones are their own section, #391).
    const gallery = within(screen.getByTestId('lens-viewer-main').parentElement!);
    expect(gallery.getAllByRole('button').filter((b) => !/^Image \d|^Previous$|^Next$/.test(b.getAttribute('aria-label') ?? ''))).toEqual([]);
  });

  it.each(locales)('has the name as its one heading, with the heart, the spec line and the price per lens, in %s', async (locale) => {
    const dict = getDictionary(locale);
    await renderProduct(sixMonth.slug, locale);
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([sixMonth.name]);
    expect(screen.getByRole('button', { name: dict.favorites.add })).toBeInTheDocument();
    expect(screen.getByText(buyBoxSpecLine(sixMonth, dict, locale))).toBeInTheDocument();
    const variant = sixMonth.variants[0];
    const priceRow = screen.getByText(dict.pdp.perUnit.single).parentElement!;
    expect(within(priceRow).getByText(formatPrice(variant.price, variant.currency, locale))).toBeInTheDocument();
  });

  it('writes the price with "₫"', async () => {
    await renderProduct(sixMonth.slug, 'vi');
    const priceRow = screen.getByText(getDictionary('vi').pdp.perUnit.single).parentElement!;
    expect(within(priceRow).getByText(/^165\.000\s?₫$/)).toBeInTheDocument();
  });

  it('opens the sign-in pop-up when a signed-out shopper taps the heart', async () => {
    await renderProduct(sixMonth.slug);
    await userEvent.click(screen.getByRole('button', { name: getDictionary('en').favorites.add }));
    expect(useAuthStore.getState().isOpen).toBe(true);
  });

  it.each(locales)('shows the Gift Box of a lens that carries one, in %s', async (locale) => {
    await renderProduct(sixMonth.slug, locale);
    const gift = sixMonth.giftBox!;
    // Desktop draws it under the gallery, a phone between the price and the unit switch: one of each.
    const boxes = screen.getAllByRole('region', { name: gift.title[locale] });
    expect(boxes).toHaveLength(2);
    expect(boxes[0].parentElement).toHaveClass('max-lg:hidden');
    expect(boxes[1].parentElement).toHaveClass('lg:hidden');
    for (const item of gift.items) expect(within(boxes[0]).getByText(item.text[locale])).toBeInTheDocument();
  });

  it('shows no Gift Box for a lens that carries none', async () => {
    expect(daily.giftBox).toBeUndefined();
    await renderProduct(daily.slug);
    expect(screen.queryByRole('region', { name: sixMonth.giftBox!.title.en })).not.toBeInTheDocument();
  });

  it('shows no badges, subtitle, star rating, promo chips, comfort, reassurance or spec table', async () => {
    const { container } = await renderProduct(daily.slug, 'vi');
    const vi = getDictionary('vi');
    for (const badge of daily.badges) expect(screen.queryByText(vi.pdp.badges[badge])).not.toBeInTheDocument();
    expect(screen.queryByText(daily.subtitle!)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(new RegExp(vi.common.rating))).not.toBeInTheDocument();
    for (const gone of ['Giảm 30K đơn đầu tiên', 'Freeship từ 300K', 'Độ thoải mái khi đeo', 'Chính hãng Hàn Quốc', 'Giấy phép Bộ Y tế', 'Thông số']) {
      expect(screen.queryByText(gone)).not.toBeInTheDocument();
    }
    expect(container.querySelector('table, dl')).toBeNull();
  });

  it('takes "Mua ngay" to checkout', async () => {
    await renderProduct(sixMonth.slug);
    await userEvent.click(screen.getByRole('button', { name: getDictionary('en').common.buyNow }));
    expect(push).toHaveBeenCalledWith('/en/checkout');
  });

  it('puts the lens in the cart with "Thêm vào giỏ"', async () => {
    await renderProduct(sixMonth.slug);
    await userEvent.click(screen.getByRole('button', { name: getDictionary('en').common.addToCart }));
    expect(useCartStore.getState().lines).toMatchObject([{ productId: sixMonth.id, variantId: sixMonth.variants[0].id, purchaseUnit: 'pair', quantity: 1 }]);
  });

  it('keeps the buttons off a phone\'s page, where the sticky bar carries them', async () => {
    await renderProduct(sixMonth.slug);
    expect(screen.getByRole('button', { name: getDictionary('en').common.buyNow }).parentElement).toHaveClass('max-lg:hidden');
  });
});

/** The frames draw no review list, helpful votes, write button or Bundle block (ADR 0037, #386). */
describe('a product page', () => {
  it('shows no review, no write or helpful button and no Bundle block', async () => {
    const product = products.find((p) => p.bundle && reviews.some((r) => r.productId === p.id && r.status === 'approved'))!;
    await renderProduct(product.slug);

    for (const r of reviews.filter((r) => r.productId === product.id)) expect(screen.queryByText(r.body)).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /review/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /write a review|helpful/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Buy together and save' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /bundle/i })).not.toBeInTheDocument();
  });
});

/** Whether an element is laid out at a width: no ancestor hides it there (the kit's `lg` breakpoint). */
function shownAt(el: Element, width: 'desktop' | 'mobile') {
  const hides = width === 'desktop' ? 'lg:hidden' : 'max-lg:hidden';
  for (let node: Element | null = el; node; node = node.parentElement) if (node.classList.contains(hides)) return false;
  return true;
}

/** A 6-month lens with all four figures and the drawn description. */
const described = lens('sweetie-black');
/** The lens the page is fed, given the questions and clips another lens carries, so every built section shows. */
const withEverything: Product = { ...described, faq: daily.faq, videos: daily.videos };
const serve = (product: Product) => vi.spyOn(catalog, 'getProductBySlug').mockResolvedValue(product);

/** Spec #384, "The product page: sections" (#389). */
describe('the product page sections', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it.each(locales)('describes the lens: the four figures, the seven rows and the three texts, in %s', async (locale) => {
    const d = getDictionary(locale).pdp.description;
    const details = described.details!;
    await renderProduct(described.slug, locale);
    const section = within(screen.getByRole('region', { name: d.title }));
    for (const [value, label] of [
      [described.specs.waterContent, d.figures.waterContent], [String(described.comfort!.wearHours), d.figures.wearHours],
      [described.specs.graphicDiameter!, d.figures.graphicDiameter], [described.specs.diameter, d.figures.diameter],
    ]) expect(section.getByText(label).previousSibling).toHaveTextContent(value);
    const rows = section.getAllByRole('term').map((term) => [term.textContent, term.nextSibling!.textContent]);
    expect(rows).toEqual(Object.entries(d.rows).map(([key, name]) => [name, details.table[key as keyof typeof details.table][locale]]));
    for (const [key, title] of Object.entries(d.texts)) {
      const text = details.texts[key as keyof typeof details.texts];
      // Desktop: the right panel's heading; a phone: an accordion.
      const panelHeading = section.getAllByRole('heading', { level: 3, name: title }).find((h) => !h.querySelector('button'))!;
      expect(shownAt(panelHeading, 'desktop') && !shownAt(panelHeading, 'mobile')).toBe(true);
      const accordion = section.getByRole('button', { name: title });
      expect(shownAt(accordion, 'mobile') && !shownAt(accordion, 'desktop')).toBe(true);
      expect(within(panelHeading.parentElement!).getByText(text.lines[0].text[locale])).toBeInTheDocument();
      if (text.intro) expect(within(panelHeading.parentElement!).getByText(text.intro[locale])).toBeInTheDocument();
    }
  });

  it('opens the first of the phone\'s three accordions', async () => {
    await renderProduct(described.slug, 'vi');
    const d = getDictionary('vi').pdp.description;
    const section = within(screen.getByRole('region', { name: d.title }));
    expect(Object.values(d.texts).map((title) => section.getByRole('button', { name: title }).getAttribute('aria-expanded'))).toEqual(['true', 'false', 'false']);
  });

  it('leaves out a figure the lens has no value for', async () => {
    const noHours = lens('savage-gray');
    expect(noHours.comfort).toBeUndefined();
    await renderProduct(noHours.slug, 'vi');
    const section = within(screen.getByRole('region', { name: getDictionary('vi').pdp.description.title }));
    expect(section.queryByText(getDictionary('vi').pdp.description.figures.wearHours)).not.toBeInTheDocument();
    expect(section.getByText(getDictionary('vi').pdp.description.figures.diameter)).toBeInTheDocument();
  });

  it('shows the description\'s picture in the desktop box when the read carries one, and no box when not', async () => {
    const title = getDictionary('en').pdp.description.title;
    const { unmount } = await renderProduct(described.slug);
    const picture = within(screen.getByRole('region', { name: title })).getByRole('img', { name: described.name });
    expect(picture.getAttribute('src')).toContain(encodeURIComponent(described.details!.image!));
    expect(shownAt(picture, 'mobile')).toBe(false);
    unmount();

    serve({ ...described, details: { ...described.details!, image: undefined } });
    await renderProduct(described.slug);
    expect(within(screen.getByRole('region', { name: title })).queryByRole('img')).not.toBeInTheDocument();
  });

  it.each(locales)('shows the returns banner, Products Home\'s picture, as no link, in %s', async (locale) => {
    await renderProduct(described.slug, locale);
    const banner = screen.getByRole('img', { name: returnsBanner.alt[locale] });
    expect(banner.getAttribute('src')).toContain(encodeURIComponent(returnsBanner.src));
    expect(banner.closest('a')).toBeNull();
  });

  it.each(locales)('asks "Lens này có êm không?" with the lens\'s questions, the first open, and no guide link, in %s', async (locale) => {
    const dict = getDictionary(locale);
    serve(withEverything);
    await renderProduct(described.slug, locale);
    const faq = within(screen.getByRole('region', { name: dict.pdp.faq.title }));
    const questions = withEverything.faq!.map((e) => faq.getByRole('button', { name: e.question[locale] }));
    expect(questions.map((q) => q.getAttribute('aria-expanded'))).toEqual(['true', ...withEverything.faq!.slice(1).map(() => 'false')]);
    expect(faq.getByText(withEverything.faq![0].answer[locale])).toBeInTheDocument();
    expect(faq.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /guide|hướng dẫn/i })).not.toBeInTheDocument();
  });

  /** The drawn order per width; recently viewed (#392) is not built yet, so it is skipped. */
  const ORDER = {
    desktop: ['description', 'banner', 'faq', 'tones', 'photos', 'videos', 'related', 'recentlyViewed'],
    mobile: ['tones', 'description', 'banner', 'faq', 'photos', 'videos', 'related', 'recentlyViewed'],
  } as const;

  it.each(['desktop', 'mobile'] as const)('puts the sections in the order the %s frame draws', async (width) => {
    const dict = getDictionary('vi');
    serve(withEverything);
    await renderProduct(described.slug, 'vi');
    const built: Partial<Record<(typeof ORDER)[typeof width][number], HTMLElement>> = {
      // The tones are drawn once per width, in a different place: the copy laid out at this width.
      tones: screen.getAllByRole('region', { name: dict.pdp.tones.title }).find((s) => shownAt(s, width)),
      photos: screen.getByRole('region', { name: dict.pdp.photos.title }),
      description: screen.getByRole('region', { name: dict.pdp.description.title }),
      banner: screen.getByRole('img', { name: returnsBanner.alt.vi }),
      faq: screen.getByRole('region', { name: dict.pdp.faq.title }),
      videos: screen.getByRole('region', { name: dict.pdp.videos.title }),
      related: screen.getByRole('region', { name: dict.pdp.related }),
    };
    const expected = ORDER[width].filter((key) => key !== 'recentlyViewed');
    for (const key of expected) expect(shownAt(built[key]!, width), key).toBe(true);
    const byPosition = [...expected].sort((a, b) => (built[a]!.compareDocumentPosition(built[b]!) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    expect(byPosition).toEqual(expected);
  });

  it('leaves out a section with no data whole, heading included', async () => {
    const dict = getDictionary('vi');
    serve({ ...daily, details: undefined, faq: undefined });
    vi.spyOn(discovery, 'getReturnsBanner').mockResolvedValue(undefined);
    await renderProduct(daily.slug, 'vi');
    expect(screen.queryByText(dict.pdp.description.title)).not.toBeInTheDocument();
    expect(screen.queryByText(dict.pdp.faq.title)).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: returnsBanner.alt.vi })).not.toBeInTheDocument();
  });

  it('reads the product, the related lenses and the returns banner on the server, and nothing else', async () => {
    const reads = [
      ...Object.keys(catalog).map((name) => [`catalog.${name}`, vi.spyOn(catalog, name as keyof typeof catalog)] as const),
      ...Object.keys(discovery).map((name) => [`discovery.${name}`, vi.spyOn(discovery, name as keyof typeof discovery)] as const),
    ];
    await renderProduct(described.slug);
    expect(reads.filter(([, spy]) => spy.mock.calls.length).map(([name]) => name).sort())
      .toEqual(['catalog.getProductBySlug', 'catalog.getRelatedProducts', 'discovery.getReturnsBanner']);
  });
});

/** Spec #384, "The product page: sections": the makeup tones, the buyers' photos, the videos and the related lenses (#391). */
describe('the product page: tones, buyers\' photos, videos and related lenses', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it.each(locales)('shows a card per makeup tone with its title, text, picture and the note, once per width, in %s', async (locale) => {
    const t = getDictionary(locale).pdp.tones;
    const tones = described.makeupTones!;
    await renderProduct(described.slug, locale);
    const sections = screen.getAllByRole('region', { name: t.title });
    // A phone draws it above the description, desktop after the questions.
    expect(sections.map((s) => [shownAt(s, 'mobile'), shownAt(s, 'desktop')])).toEqual([[true, false], [false, true]]);
    for (const section of sections) {
      const cards = within(section).getAllByRole('article');
      expect(cards.map((card) => within(card).getByRole('heading', { level: 3 }).textContent)).toEqual(tones.map((tone) => tone.title[locale]));
      tones.forEach((tone, i) => {
        const card = within(cards[i]);
        expect(card.getByText(tone.text[locale])).toBeInTheDocument();
        expect(card.getByText(t.note)).toBeInTheDocument();
        expect(cards[i].querySelector('img')!.getAttribute('src')).toContain(encodeURIComponent(tone.image));
      });
    }
  });

  it.each(locales)('shows the buyers\' photos under the heading and its line, none a button or a link, in %s', async (locale) => {
    const t = getDictionary(locale).pdp.photos;
    const photos = described.buyerPhotos!;
    await renderProduct(described.slug, locale);
    const section = within(screen.getByRole('region', { name: t.title }));
    expect(section.getByText(t.subtitle)).toBeInTheDocument();
    const pictures = photos.map((_, i) => section.getByRole('img', { name: fill(t.photo, { n: i + 1 }) }));
    pictures.forEach((picture, i) => {
      expect(picture.getAttribute('src')).toContain(encodeURIComponent(photos[i].image));
      expect(picture.closest('a, button')).toBeNull();
    });
  });

  it.each(locales)('plays each video inside its card, and names this lens under it on a phone, as no link, in %s', async (locale) => {
    const t = getDictionary(locale).pdp.videos;
    serve(withEverything);
    await renderProduct(described.slug, locale);
    const region = screen.getByRole('region', { name: t.title });
    const section = within(region);
    expect(section.getByText(t.subtitle)).toBeInTheDocument();
    const lensLines = section.getAllByText(fill(t.lensUsed, { name: described.name }));
    expect(lensLines).toHaveLength(withEverything.videos!.length);
    for (const line of lensLines) expect(shownAt(line, 'mobile') && !shownAt(line, 'desktop')).toBe(true);
    expect(section.queryByRole('link')).not.toBeInTheDocument();
    for (const video of withEverything.videos!) {
      expect(section.getByText(video.title[locale])).toBeInTheDocument();
      await userEvent.click(section.getByRole('button', { name: fill(t.play, { title: video.title[locale] }) }));
      expect(region.querySelector(`video[src="${video.video}"]`)).toBeInTheDocument();
    }
  });

  it.each(locales)('shows the related lenses the read returns as product cards, with no "see more" link, in %s', async (locale) => {
    const dict = getDictionary(locale);
    const related = await catalog.getRelatedProducts(described, 8);
    expect(related.length).toBeGreaterThan(0);
    await renderProduct(described.slug, locale);
    const section = within(screen.getByRole('region', { name: dict.pdp.related }));
    expect(section.getAllByRole('link', { name: new RegExp(`^${dict.collection.card.details} `) }).map((a) => a.getAttribute('href')))
      .toEqual(related.map((p) => `/${locale}/product/${p.slug}`));
    expect(section.queryByRole('link', { name: dict.common.seeMore })).not.toBeInTheDocument();
  });

  it.each(locales)('leaves out the tones, the photos, the videos and the related lenses whole when the lens has none, in %s', async (locale) => {
    const dict = getDictionary(locale);
    serve({ ...described, makeupTones: undefined, buyerPhotos: undefined, videos: undefined });
    vi.spyOn(catalog, 'getRelatedProducts').mockResolvedValue([]);
    await renderProduct(described.slug, locale);
    for (const title of [dict.pdp.tones.title, dict.pdp.photos.title, dict.pdp.photos.subtitle, dict.pdp.videos.title, dict.pdp.videos.subtitle, dict.pdp.related]) {
      expect(screen.queryByText(title)).not.toBeInTheDocument();
    }
  });
});
