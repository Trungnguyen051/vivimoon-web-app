import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProductPage from './page';
import { products, reviews } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales, type Locale } from '@/lib/i18n/config';
import { buyBoxSpecLine } from '@/lib/products/plp-card';
import { formatPrice } from '@/lib/utils/format';
import { useCartStore } from '@/features/cart/cart-store';
import { useSessionStore } from '@/features/session/session-store';
import { useAuthStore } from '@/features/auth/auth-store';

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
    expect(screen.queryByText(/makeup tones/i)).not.toBeInTheDocument();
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
