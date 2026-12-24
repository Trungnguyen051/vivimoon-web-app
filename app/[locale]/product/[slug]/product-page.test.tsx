import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProductPage from './page';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales, type Locale } from '@/lib/i18n/config';
import { buyBoxSpecLine } from '@/lib/products/plp-card';
import { formatPrice } from '@/lib/utils/format';
import { fill } from '@/lib/i18n/fill';
import { useCartStore } from '@/features/cart/cart-store';
import { useSessionStore } from '@/features/session/session-store';
import { useAuthStore } from '@/features/auth/auth-store';
import { endFlights, flight, startFlights } from '@/tests/flight';
import { lastToast, resetToasts, toasts } from '@/tests/toasts';
import { useCartBadgeHold } from '@/features/cart/fly-to-cart';
import { chipPower } from '@/lib/products/rx-ranges';
import { atWidth } from '@/tests/at-width';
import { layOutSlides } from '@/tests/lay-out-slides';
import { catalog } from '@/lib/api/resources/catalog';
import { discovery } from '@/lib/api/resources/discovery';
import { returnsBanner } from '@/content/mock/products-home';
import type { Product } from '@/lib/types';
import { GET as listProducts } from '@/app/api/products/route';
import { RECENTLY_VIEWED_KEY, readRecentlyViewed } from '@/features/recently-viewed/recently-viewed';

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
  resetToasts();
  localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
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
    expect(screen.queryByLabelText(/Đánh giá/)).not.toBeInTheDocument();
    for (const gone of ['Giảm 30K đơn đầu tiên', 'Freeship từ 300K', 'Độ thoải mái khi đeo', 'Chính hãng Hàn Quốc', 'Giấy phép Bộ Y tế', 'Thông số']) {
      expect(screen.queryByText(gone)).not.toBeInTheDocument();
    }
    expect(container.querySelector('table, dl')).toBeNull();
  });

  it('takes "Mua ngay" to checkout', async () => {
    atWidth(true);
    await renderProduct(sixMonth.slug);
    await userEvent.click(screen.getByRole('button', { name: getDictionary('en').common.buyNow }));
    expect(push).toHaveBeenCalledWith('/en/checkout');
  });

  it('puts the lens in the cart with "Thêm vào giỏ"', async () => {
    atWidth(true);
    await renderProduct(sixMonth.slug);
    await userEvent.click(screen.getByRole('button', { name: getDictionary('en').common.addToCart }));
    expect(useCartStore.getState().lines).toMatchObject([{ productId: sixMonth.id, variantId: sixMonth.variants[0].id, purchaseUnit: 'pair', quantity: 1 }]);
  });

});

/**
 * Spec #384, "The product page on mobile: bar, sheet and toast" and "After Thêm vào giỏ: the
 * flight" (#390), with the owner's ruling of 20 Dec: the line is in the cart at the tap, and the
 * toast shows when the badge shows the new number (the flight lands; at once when nothing flies).
 */
describe('buying from the product page', () => {
  const en = getDictionary('en');
  /** The page's buy box measures its power grid at the tap; the test says whether it is on screen. */
  let shown = false;
  /** Where the grid's top sits when on screen: by default well above the bar. */
  let shownTop = 100;
  let gridDict = en;
  beforeEach(() => {
    shown = false;
    shownTop = 100;
    gridDict = en;
    const real = HTMLElement.prototype.getBoundingClientRect;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      // On screen: the grid's box sits in the window above the bar; off: it ends above the window.
      // The page's first power grid: the left eye's for a pair, the one grid for a single lens.
      const grid = screen.queryAllByRole('group', { name: (name) => name === gridDict.rx.leftGrid || name === gridDict.rx.power })[0];
      if (!grid || !this.contains(grid)) return real.call(this);
      return shown ? new DOMRect(0, shownTop, 375, 300) : new DOMRect(0, -400, 375, 300);
    });
  });
  const gridOnScreen = (on: boolean, dict = en) => { shown = on; gridDict = dict; };
  const sheet = (dict = en) => screen.getByRole('dialog', { name: dict.pdp.chooseRx });
  const chipIn = (scope: HTMLElement, grid: string, label: string) =>
    within(within(scope).getByRole('group', { name: grid })).getByRole('button', { name: label });
  const toast = lastToast;
  const firstPower = chipPower(sixMonth.powers.find((p) => p.available)!.sph);
  /** Two available powers past the first, so a pick differs from the start. */
  const [p1, p2] = sixMonth.powers.filter((p) => p.available).slice(1, 3).map((p) => chipPower(p.sph));
  const openSheet = async (dict = en) => {
    gridOnScreen(false, dict);
    await userEvent.click(screen.getByRole('button', { name: dict.common.addToCart }));
    return sheet(dict);
  };

  describe('on a phone', () => {
    beforeEach(() => atWidth(false));

    it('carries "Mua ngay" and "Thêm vào giỏ" in a bar fixed to the bottom, which a desktop lays inline', async () => {
      await renderProduct(sixMonth.slug);
      const bar = screen.getByRole('button', { name: en.common.buyNow }).parentElement!;
      expect(bar).toContainElement(screen.getByRole('button', { name: en.common.addToCart }));
      expect(bar).toHaveClass('max-lg:fixed', 'max-lg:bottom-0', 'max-lg:inset-x-0');
      // The page keeps room for it under the footer (app/globals.css, measured in a browser).
      expect(bar).toHaveAttribute('data-buy-bar');
    });

    it('acts on the page\'s buy box while its power grid is on screen', async () => {
      await renderProduct(sixMonth.slug);
      gridOnScreen(true);
      await userEvent.click(chipIn(document.body, en.rx.leftGrid, p1));
      await userEvent.click(screen.getByRole('button', { name: en.common.addToCart }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(useCartStore.getState().lines).toMatchObject([{ productId: sixMonth.id, purchaseUnit: 'pair', rx: { left: { sph: -Number(p1) } } }]);

      await userEvent.click(screen.getByRole('button', { name: en.common.buyNow }));
      expect(push).toHaveBeenCalledWith('/en/checkout');
    });

    it('acts on the page\'s buy box when tapped with the grid on screen before any scroll', async () => {
      await renderProduct(sixMonth.slug);
      gridOnScreen(true);
      await userEvent.click(screen.getByRole('button', { name: en.common.addToCart }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(useCartStore.getState().lines).toHaveLength(1);
    });

    it('opens the sheet when the grid\'s top shows only behind the bar, as tall as the bar measures', async () => {
      await renderProduct(sixMonth.slug);
      const bar = document.querySelector<HTMLElement>('[data-buy-bar]')!;
      vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) { return this === bar ? 100 : 0; });
      gridOnScreen(true);
      shownTop = window.innerHeight - 90;
      await userEvent.click(screen.getByRole('button', { name: en.common.addToCart }));
      expect(sheet()).toBeInTheDocument();
      expect(useCartStore.getState().lines).toEqual([]);
    });

    it.each([['Thêm vào giỏ', en.common.addToCart], ['Mua ngay', en.common.buyNow]])(
      'opens the "Chọn độ cận" sheet from %s once the grid is scrolled past, adding nothing', async (_, name) => {
        await renderProduct(sixMonth.slug);
        gridOnScreen(true);
        gridOnScreen(false);
        await userEvent.click(screen.getByRole('button', { name }));
        expect(sheet()).toBeInTheDocument();
        expect(useCartStore.getState().lines).toEqual([]);
        expect(push).not.toHaveBeenCalled();
      },
    );

    it('Escape closes only the power hint open in the sheet, then the sheet', async () => {
      await renderProduct(sixMonth.slug);
      const dialog = await openSheet();
      act(() => within(dialog).getByRole('button', { name: en.rx.hint.title }).focus());
      expect(await screen.findByRole('tooltip')).toBeInTheDocument();

      await userEvent.keyboard('{Escape}');

      await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
      expect(sheet()).toBeInTheDocument();
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it.each(locales)('draws the sheet with the picture, name, price, spec line and buy box, its buttons pinned, and no "Chi tiết", in %s', async (locale) => {
      const dict = getDictionary(locale);
      expect(dict.pdp.chooseRx.trim()).not.toBe('');
      await renderProduct(sixMonth.slug, locale);
      const body = within(await openSheet(dict));
      expect(body.getByRole('heading', { name: dict.pdp.chooseRx })).toBeInTheDocument();
      expect(body.getByText(sixMonth.name)).toBeInTheDocument();
      const variant = sixMonth.variants[0];
      expect(body.getByText(formatPrice(variant.price, variant.currency, locale))).toBeInTheDocument();
      expect(body.getByText(dict.pdp.perUnit.single)).toBeInTheDocument();
      expect(body.getByText(buyBoxSpecLine(sixMonth, dict, locale))).toBeInTheDocument();
      expect(body.getByRole('group', { name: dict.pdp.buyAs })).toBeInTheDocument();
      expect(body.getByRole('group', { name: dict.rx.leftGrid })).toBeInTheDocument();
      expect(body.getByRole('group', { name: dict.rx.rightGrid })).toBeInTheDocument();
      expect(body.getByText(dict.pdp.quantity)).toBeInTheDocument();
      const buyNow = body.getByRole('button', { name: dict.common.buyNow });
      expect(buyNow.parentElement).toContainElement(body.getByRole('button', { name: dict.common.addToCart }));
      expect(buyNow.parentElement).toHaveClass('sticky', 'bottom-0');
      expect(body.queryByRole('link', { name: dict.collection.card.details })).not.toBeInTheDocument();
    });

    // One choice, two tests (page to sheet, sheet to page and back), their queries kept in the page's
    // buy box (the bar's parent) or the sheet: as one test of whole-page queries it ran near the 5s limit.
    const pageBuyBox = () => document.querySelector<HTMLElement>('[data-buy-bar]')!.parentElement!;
    const openFrom = async (page: HTMLElement) => {
      gridOnScreen(false);
      await userEvent.click(within(page).getByRole('button', { name: en.common.addToCart }));
      return sheet();
    };

    it('shares one choice: a power or quantity picked on the page shows in the sheet', async () => {
      await renderProduct(sixMonth.slug);
      const page = pageBuyBox();
      gridOnScreen(true);
      await userEvent.click(chipIn(page, en.rx.leftGrid, p1));
      await userEvent.click(within(page).getByRole('button', { name: en.common.increaseQty }));
      const body = await openFrom(page);
      expect(chipIn(body, en.rx.leftGrid, p1)).toHaveAttribute('aria-pressed', 'true');
      expect(within(body).getByRole('button', { name: en.common.increaseQty }).previousElementSibling).toHaveTextContent('2');
    });

    it('shares one choice: a unit or power picked in the sheet shows on the page, and back', async () => {
      await renderProduct(sixMonth.slug);
      const page = pageBuyBox();
      let body = await openFrom(page);
      await userEvent.click(chipIn(body, en.rx.leftGrid, p1));
      await userEvent.click(chipIn(body, en.rx.rightGrid, p2));
      await userEvent.click(within(body).getByRole('button', { name: en.pdp.unitOptions.single }));
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(within(page).getByRole('button', { name: en.pdp.unitOptions.single })).toHaveAttribute('aria-pressed', 'true');
      expect(chipIn(page, en.rx.power, p1)).toHaveAttribute('aria-pressed', 'true');

      await userEvent.click(within(page).getByRole('button', { name: en.pdp.unitOptions.pair }));
      body = await openFrom(page);
      expect(chipIn(body, en.rx.rightGrid, p2)).toHaveAttribute('aria-pressed', 'true');
    });

    it.each(locales)('closes the sheet after "Thêm vào giỏ", puts the line in the cart and toasts the pair, in %s', async (locale) => {
      const dict = getDictionary(locale);
      await renderProduct(sixMonth.slug, locale);
      const body = await openSheet(dict);
      await userEvent.click(chipIn(body, dict.rx.leftGrid, p1));
      await userEvent.click(chipIn(body, dict.rx.rightGrid, p2));
      await userEvent.click(within(body).getByRole('button', { name: dict.common.addToCart }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(useCartStore.getState().lines).toMatchObject([{ purchaseUnit: 'pair', rx: { left: { sph: -Number(p1) }, right: { sph: -Number(p2) } } }]);
      expect(toast()).toMatchObject({ tone: 'success', message: fill(dict.pdp.added.pair, { name: sixMonth.name, left: p1, right: p2 }) });
    });

    it.each(locales)('toasts one lens with its one power, from the bar, in %s', async (locale) => {
      const dict = getDictionary(locale);
      await renderProduct(sixMonth.slug, locale);
      gridOnScreen(true, dict);
      await userEvent.click(screen.getByRole('button', { name: dict.pdp.unitOptions.single }));
      await userEvent.click(chipIn(document.body, dict.rx.power, p2));
      await userEvent.click(screen.getByRole('button', { name: dict.common.addToCart }));
      expect(toast()).toMatchObject({ tone: 'success', message: fill(dict.pdp.added.single, { name: sixMonth.name, power: p2 }) });
    });

    it('follows "Mua ngay" from the sheet to checkout, closing it, with no toast', async () => {
      await renderProduct(sixMonth.slug);
      const body = await openSheet();
      await userEvent.click(within(body).getByRole('button', { name: en.common.buyNow }));
      expect(push).toHaveBeenCalledWith('/en/checkout');
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(useCartStore.getState().lines).toEqual([]);
      expect(toast()).toBeUndefined();
    });
  });

  describe('with a flight', () => {
    beforeEach(startFlights);
    afterEach(endFlights);
    /** The picture the flight copied: the copy keeps the source's `sizes`. */
    const flewFrom = () => (flight.animate.mock.contexts[1] as HTMLElement).getAttribute('sizes');
    const gallerySizes = () => within(screen.getByTestId('lens-viewer-main')).getByRole('img').getAttribute('sizes');

    it('flies from the gallery\'s main picture on a phone, and toasts when it lands', async () => {
      atWidth(false);
      await renderProduct(sixMonth.slug);
      gridOnScreen(true);
      await userEvent.click(screen.getByRole('button', { name: en.common.addToCart }));
      expect(flewFrom()).toBe(gallerySizes());
      expect(useCartStore.getState().lines).toHaveLength(1);
      expect(toasts()).toEqual([]);
      flight.land();
      await waitFor(() => expect(toasts()).toHaveLength(1));
    });

    it('flies from the picture in view, not the first one, after the gallery has moved', async () => {
      atWidth(true);
      layOutSlides();
      await renderProduct(sixMonth.slug);
      await userEvent.click(screen.getByRole('button', { name: `${en.common.image} 2: ${sixMonth.name}` }));
      await userEvent.click(screen.getByRole('button', { name: en.common.addToCart }));
      expect((flight.animate.mock.contexts[1] as HTMLElement).getAttribute('src')).toContain(encodeURIComponent(sixMonth.images[1]));
    });

    it('flies from the sheet\'s picture when the add came from the sheet', async () => {
      atWidth(false);
      await renderProduct(sixMonth.slug);
      const body = await openSheet();
      // The sheet's picture is decorative (alt=""), beside the name: the only 88px picture in it.
      expect(body.querySelector('img[sizes="88px"]')).not.toBeNull();
      await userEvent.click(within(body).getByRole('button', { name: en.common.addToCart }));
      expect(flewFrom()).toBe('88px');
      expect(toasts()).toEqual([]);
      flight.land();
      await waitFor(() => expect(toasts()).toHaveLength(1));
    });

    it('flies from the gallery\'s main picture on a desktop, and toasts when it lands', async () => {
      atWidth(true);
      await renderProduct(sixMonth.slug);
      await userEvent.click(screen.getByRole('button', { name: en.common.addToCart }));
      expect(flewFrom()).toBe(gallerySizes());
      expect(toasts()).toEqual([]);
      flight.land();
      await waitFor(() => expect(toasts()).toEqual([
        { tone: 'success', message: fill(en.pdp.added.pair, { name: sixMonth.name, left: firstPower, right: firstPower }) },
      ]));
      expect(useCartBadgeHold.getState().held).toBeNull();
    });

    it('plays no flight on "Mua ngay"', async () => {
      atWidth(false);
      await renderProduct(sixMonth.slug);
      gridOnScreen(true);
      await userEvent.click(screen.getByRole('button', { name: en.common.buyNow }));
      expect(flight.animate).not.toHaveBeenCalled();
      expect(toast()).toBeUndefined();
    });
  });
});

/** The frames draw no review list, helpful votes, write button or Bundle block (ADR 0037, #386). */
describe('a product page', () => {
  it('shows no review, no write or helpful button and no Bundle block', async () => {
    const product = products.find((p) => p.bundle)!;
    await renderProduct(product.slug);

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
      const cards = within(section).getAllByRole('group');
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

  it.each(locales)('plays each video inside its card, and names this lens under it on a phone with the drawn arrow, as no link, in %s', async (locale) => {
    const t = getDictionary(locale).pdp.videos;
    serve(withEverything);
    await renderProduct(described.slug, locale);
    const region = screen.getByRole('region', { name: t.title });
    const section = within(region);
    expect(section.getByText(t.subtitle)).toBeInTheDocument();
    const lensLines = section.getAllByText(fill(t.lensUsed, { name: described.name }));
    expect(lensLines).toHaveLength(withEverything.videos!.length);
    for (const line of lensLines) {
      expect(shownAt(line, 'mobile') && !shownAt(line, 'desktop')).toBe(true);
      // The drawn arrow is decoration: the line is no link.
      expect(line.querySelector('[aria-hidden="true"]')).toHaveTextContent('→');
    }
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
    // Every link opens one of those lenses: none leads on to a longer list.
    for (const link of section.getAllByRole('link')) expect(related.map((p) => `/${locale}/product/${p.slug}`)).toContain(link.getAttribute('href'));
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

/** Spec #384, "Recently Viewed" (#392). */
describe('recently viewed', () => {
  /** The browser's reads land on the real route handler, so the page's client read goes through `GET /api/products?ids=`. */
  const routeFetch = () => {
    const fetchMock = vi.fn(async (url: string) => url.startsWith('/api/products?')
      ? listProducts(new Request(`http://localhost${url}`))
      // Any other read the page makes (a member's hearts) is answered with nothing.
      : new Response(JSON.stringify({ ok: false, error: { code: 'not_found', message: '' } }), { status: 404 }));
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  };
  const store = (...slugs: string[]) => localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(slugs.map((slug) => lens(slug).id)));
  const region = (locale: Locale = 'vi') => screen.findByRole('region', { name: getDictionary(locale).pdp.recentlyViewed });
  /** The lens names on the row's cards: each card's name link (its picture link is hidden, "Chi tiết" is named otherwise). */
  const cardNames = (section: HTMLElement) =>
    within(section).getAllByRole('link').filter((a) => products.some((p) => p.name === a.textContent)).map((a) => a.textContent);

  it('records the lens a product page opens, newest first', async () => {
    routeFetch();
    store('sandkiss');
    await renderProduct(described.slug, 'vi');
    await waitFor(() => expect(readRecentlyViewed()).toEqual([described.id, lens('sandkiss').id]));
  });

  it.each(locales)('shows the lenses opened before as product cards, newest first, without the one on screen, in %s', async (locale) => {
    const fetchMock = routeFetch();
    store('shadow-end', described.slug, 'sandkiss');
    await renderProduct(described.slug, locale);
    const section = await region(locale);
    expect(within(section).getByRole('heading', { level: 2 })).toHaveTextContent(getDictionary(locale).pdp.recentlyViewed);
    expect(within(section).getAllByRole('link', { name: /^(Shadow End|Sandkiss)$/ }).map((a) => a.textContent)).toEqual(['Shadow End', 'Sandkiss']);
    expect(within(section).queryByText(described.name)).not.toBeInTheDocument();
    const reads = fetchMock.mock.calls.map(([url]) => url).filter((url) => url.startsWith('/api/products'));
    expect(reads).toHaveLength(1);
    expect(new URL(reads[0], 'http://localhost').searchParams.get('ids')).toBe([lens('shadow-end').id, lens('sandkiss').id].join(','));
  });

  it('shows the same row to a member as to a guest', async () => {
    routeFetch();
    store('sandkiss');
    useSessionStore.setState({ status: 'authenticated', user: { id: 'u1' } as never });
    await renderProduct(described.slug, 'vi');
    expect(within(await region()).getByRole('link', { name: 'Sandkiss' })).toBeInTheDocument();
  });

  it('skips a stored id the read no longer returns', async () => {
    routeFetch();
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(['gone-lens', lens('sandkiss').id]));
    await renderProduct(described.slug, 'vi');
    const section = await region();
    expect(within(section).getAllByRole('link', { name: /^Sandkiss$/ })).toHaveLength(1);
    expect(cardNames(section)).toEqual(['Sandkiss']);
  });

  it.each(['desktop', 'mobile'] as const)('is the last section of the page, after the related lenses, on %s', async (width) => {
    routeFetch();
    store('sandkiss');
    serve(withEverything);
    await renderProduct(described.slug, 'vi');
    const section = await region();
    expect(shownAt(section, width)).toBe(true);
    const related = screen.getByRole('heading', { name: getDictionary('vi').pdp.related });
    expect(related.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(section.parentElement!.lastElementChild).toBe(section);
  });

  it('leaves the section out when no other lens was opened, and reads nothing', async () => {
    const fetchMock = routeFetch();
    store(described.slug);
    await renderProduct(described.slug, 'vi');
    await waitFor(() => expect(readRecentlyViewed()).toEqual([described.id]));
    expect(screen.queryByText(getDictionary('vi').pdp.recentlyViewed)).not.toBeInTheDocument();
    expect(fetchMock.mock.calls.filter(([url]) => url.startsWith('/api/products'))).toEqual([]);
  });

  it('leaves the section out when the read fails', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: false, error: { code: 'internal', message: 'down' } }), { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);
    store('sandkiss');
    await renderProduct(described.slug, 'vi');
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await act(async () => {});
    expect(screen.queryByText(getDictionary('vi').pdp.recentlyViewed)).not.toBeInTheDocument();
  });

  it('leaves the section out when every stored lens is gone', async () => {
    routeFetch();
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(['gone-lens']));
    await renderProduct(described.slug, 'vi');
    await act(async () => {});
    await act(async () => {});
    expect(screen.queryByText(getDictionary('vi').pdp.recentlyViewed)).not.toBeInTheDocument();
  });
});
