import { describe, it, expect, vi as vitest, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductCard } from './product-card';
import type { Product } from '@/lib/types';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales } from '@/lib/i18n/config';
import { vi } from '@/lib/i18n/dictionaries/vi';
import { useSessionStore } from '@/features/session/session-store';
import { useAuthStore } from '@/features/auth/auth-store';
import { AuthPopupMount, authDialog } from '@/tests/auth-popup';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';

vitest.mock('next/navigation', () => ({
  useRouter: () => ({ push: vitest.fn(), refresh: vitest.fn() }),
  usePathname: () => '/vi/collection/all-lenses',
}));

const fetchMock = vitest.fn();
vitest.stubGlobal('fetch', fetchMock);
const ok = (data: unknown) => Promise.resolve(new Response(JSON.stringify({ ok: true, data })));

/** Sandkiss as the frame draws it: "Mới", Khoá ẩm, 1 tháng, GDIA 13.3, 95.000₫ and -28%. */
const sandkiss: Product = {
  id: 'p-sandkiss', slug: 'sandkiss', name: 'Sandkiss', brandId: 'v', brandName: 'Vivimoon',
  productLine: 'coMau', replacement: 'monthly', description: '',
  images: ['/a.jpg', '/b.jpg'], badges: ['bestseller', 'sale'], cardBadge: 'new', discountPercent: 28,
  cardPrice: { price: 95_000, currency: 'VND' },
  specs: { material: 'Hydrogel', waterContent: '', baseCurve: '', diameter: '14.2mm', graphicDiameter: '13.3mm', origin: '' },
  requiresRx: true, powers: [],
  variants: [
    { id: 'v1', sku: 'S1', color: 'brown', colorLabel: 'Brown', price: 95_000, currency: 'VND', stock: 5 },
    { id: 'v2', sku: 'S2', color: 'gray', colorLabel: 'Gray', price: 95_000, currency: 'VND', stock: 5 },
  ],
  rating: 4.9, reviewCount: 3, soldCount: 3200,
};

const clear: Product = {
  ...sandkiss, id: 'p-aqua', slug: 'aqua', name: 'Aqua Daily', productLine: 'trongSuot', replacement: 'daily',
  specs: { ...sandkiss.specs, material: 'Silicone Hydrogel', graphicDiameter: undefined },
};

/** A lens the API gives no badge and no discount, though it has merchandising badges and a "was" price. */
const plain: Product = {
  ...sandkiss, cardBadge: undefined, discountPercent: undefined,
  variants: [{ id: 'v1', sku: 'S1', price: 95_000, compareAtPrice: 125_000, currency: 'VND', stock: 5 }],
};

beforeEach(() => {
  fetchMock.mockReset();
  useSessionStore.setState({ user: null, status: 'anonymous' });
  useAuthStore.setState({ isOpen: false, step: 'sign-in' });
});

describe('ProductCard', () => {
  it('shows the picture, heart, badge, name, spec line, price with its discount pill, and both buttons', () => {
    const { container } = render(<ProductCard product={sandkiss} locale="vi" dict={vi} />);
    expect(container.querySelectorAll('img')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Thêm Sandkiss vào yêu thích' })).toBeInTheDocument();
    expect(screen.getByText('Mới')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sandkiss' })).toBeInTheDocument();
    expect(screen.getByText('Khoá ẩm • 1 tháng • GDIA 13.3')).toBeInTheDocument();
    expect(screen.getByText('-28%')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Thêm vào giỏ Sandkiss' })).toHaveTextContent('Thêm vào giỏ');
    expect(screen.getByRole('link', { name: 'Chi tiết Sandkiss' })).toHaveTextContent('Chi tiết');
  });

  it.each(locales)('writes the price through the shared formatter with "₫" in %s', (locale) => {
    render(<ProductCard product={sandkiss} locale={locale} dict={getDictionary(locale)} />);
    expect(screen.getByText('95.000₫')).toBeInTheDocument();
  });

  it.each([
    ['vi', 'Khoá ẩm • 1 tháng • GDIA 13.3', 'Mắt thở • 1 ngày • Trong suốt'],
    ['en', 'Moisture-lock • 1 month • GDIA 13.3', 'Breathable • 1 day • Clear'],
  ] as const)('writes the spec line as drawn, with the clear word in place of GDIA for a clear lens, in %s', (locale, colored, clearLine) => {
    const dict = getDictionary(locale);
    render(<><ProductCard product={sandkiss} locale={locale} dict={dict} /><ProductCard product={clear} locale={locale} dict={dict} /></>);
    expect(screen.getByText(colored)).toBeInTheDocument();
    expect(screen.getByText(clearLine)).toBeInTheDocument();
  });

  it('shows the price the lens carries, not one it picks from the variants', () => {
    render(<ProductCard product={{ ...sandkiss, cardPrice: { price: 89_000, currency: 'VND' } }} locale="vi" dict={vi} />);
    expect(screen.getByText('89.000₫')).toBeInTheDocument();
    expect(screen.queryByText('95.000₫')).toBeNull();
  });

  it('shows the badge and discount the lens carries, and none when it carries none', () => {
    render(<ProductCard product={plain} locale="vi" dict={vi} />);
    for (const label of Object.values(vi.pdp.badges)) expect(screen.queryByText(label)).toBeNull();
    expect(screen.queryByText(/%/)).toBeNull();
    expect(screen.queryByText('125.000₫')).toBeNull();
  });

  it('shows no rating, sold count, swatches, "So sánh" button, "/ chiếc", hover photo or power line', () => {
    const { container } = render(<ProductCard product={sandkiss} locale="vi" dict={vi} />);
    expect(screen.queryByRole('img', { name: new RegExp(vi.common.rating) })).toBeNull();
    expect(screen.queryByText('4.9')).toBeNull();
    expect(screen.queryByText(/Đã bán/)).toBeNull();
    expect(container.querySelectorAll('span[title]')).toHaveLength(0);
    expect(screen.queryByText(/\+\d+ màu/)).toBeNull();
    expect(screen.queryByRole('button', { name: /so sánh/i })).toBeNull();
    expect(screen.queryByText('/ chiếc')).toBeNull();
    expect(container.querySelectorAll('img')).toHaveLength(1);
    expect(screen.queryByText(/Có sẵn/)).toBeNull();
  });

  it('shows the picture its caller chooses for a view', () => {
    const { container } = render(<ProductCard product={sandkiss} locale="vi" dict={vi} image="/view.jpg" />);
    expect(container.querySelector('img')?.getAttribute('src')).toContain('view.jpg');
  });

  it('"Thêm vào giỏ" opens Quick add for the lens', async () => {
    render(<ProductCard product={sandkiss} locale="vi" dict={vi} />);
    await userEvent.click(screen.getByRole('button', { name: 'Thêm vào giỏ Sandkiss' }));
    expect(screen.getByRole('dialog', { name: vi.quickAdd.title })).toHaveTextContent('Sandkiss');
  });

  it('"Chi tiết", the picture and the name each lead to the product page', () => {
    const { container } = render(<ProductCard product={sandkiss} locale="vi" dict={vi} />);
    const picture = container.querySelector('img')!.closest('a')!;
    const links = [screen.getByRole('link', { name: 'Chi tiết Sandkiss' }), picture, screen.getByRole('link', { name: 'Sandkiss' })];
    for (const link of links) {
      const href = link.getAttribute('href')!;
      expect(href).toBe('/vi/product/sandkiss');
      expect(resolveRoute(SEGMENT_ROOT, pathSegments(href, { stripLocale: true })), href).toEqual({ viaDynamic: true });
    }
  });

  it('signed out, the heart opens the sign-in pop-up over the page', async () => {
    render(<><ProductCard product={sandkiss} locale="vi" dict={vi} /><AuthPopupMount locale="vi" /></>);
    await userEvent.click(screen.getByRole('button', { name: 'Thêm Sandkiss vào yêu thích' }));
    expect(await authDialog()).toHaveAccessibleName(vi.auth.signInTitle);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('signed in, the heart saves the favourite', async () => {
    useSessionStore.getState().setUser({ id: 'u-1', name: 'Mai', phone: '0912345678' });
    fetchMock.mockImplementation(() => ok([]));
    render(<ProductCard product={sandkiss} locale="vi" dict={vi} />);
    const heart = screen.getByRole('button', { name: 'Thêm Sandkiss vào yêu thích' });
    await userEvent.click(heart);
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(post?.[0]).toBe('/api/account/favorites');
    expect(JSON.parse(post?.[1].body)).toEqual({ productId: 'p-sandkiss' });
    expect(heart).toHaveAttribute('aria-pressed', 'true');
  });

});
