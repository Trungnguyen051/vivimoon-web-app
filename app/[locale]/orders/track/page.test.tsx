import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, renderHook, act, screen, within } from '@testing-library/react';
import { resetAnsweredActions, useLiveOrder } from '@/components/commerce/cancel-order-dialog';
import { fetchViaSelf } from '@/lib/api/server-fetch';
import type { Order } from '@/lib/api/schemas/orders';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { pathSegments, resolveRoute, SEGMENT_ROOT } from '@/tests/route-tree';
import TrackOrderPage, { generateMetadata } from './page';

vi.mock('@/lib/api/server-fetch', () => ({ fetchViaSelf: vi.fn() }));
const mockedFetchViaSelf = vi.mocked(fetchViaSelf);

const nav = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => nav,
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

vi.mock('@/components/commerce/order-detail-view', () => ({
  OrderDetailView: ({ order }: { order: Order }) => <p>order {order.code}</p>,
}));

const dict = getDictionary('vi').tracking;
const order = { id: 'o1', code: 'VVM-SEED0001', lines: [] } as unknown as Order;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

const page = (code?: string, locale: Locale = 'vi') =>
  TrackOrderPage({ params: Promise.resolve({ locale }), searchParams: Promise.resolve(code === undefined ? {} : { code }) });
const renderPage = async (code?: string, locale?: Locale) => render(await page(code, locale));

describe('Track Order page (Order Lookup)', () => {
  beforeEach(() => { mockedFetchViaSelf.mockReset(); nav.refresh.mockReset(); resetAnsweredActions(); });

  it.each(locales)('%s: draws the hero, a GET form to itself and the idle prompt', async (locale) => {
    const t = getDictionary(locale).tracking;
    await renderPage(undefined, locale);

    expect(screen.getByRole('heading', { level: 1, name: t.title })).toBeInTheDocument();
    for (const words of [t.eyebrow, t.subtitle, t.helper, t.idle]) expect(screen.getByText(words)).toBeInTheDocument();

    const form = screen.getByRole('search');
    expect(form).toHaveAttribute('action', `/${locale}/orders/track`);
    expect(form).toHaveAttribute('method', 'get');
    const field = within(form).getByRole('textbox', { name: t.code });
    expect(field).toHaveAttribute('name', 'code');
    expect(field).toHaveAttribute('placeholder', t.placeholder);
    expect(field).toHaveAccessibleDescription(t.helper);
    // Both widths' words are in the page; CSS shows one (the stories assert which).
    expect(within(form).getByRole('button')).toHaveTextContent(t.submit + t.submitDesktop);
    expect(mockedFetchViaSelf).not.toHaveBeenCalled();
  });

  it.each(locales)('%s: keeps the code out of the Referer header, and the page out of search engines', async (locale) => {
    expect(await generateMetadata({ params: Promise.resolve({ locale }) })).toEqual({
      title: getDictionary(locale).nav.orderTracking, referrer: 'no-referrer', robots: { index: false, follow: false },
    });
  });

  it('renders the order inline when the code matches, keeping the code in the field', async () => {
    mockedFetchViaSelf.mockResolvedValue(json({ ok: true, data: order }));
    await renderPage('#vvm-seed0001');
    expect(mockedFetchViaSelf).toHaveBeenCalledWith('/api/orders/track?code=%23vvm-seed0001');
    expect(screen.getByText('order VVM-SEED0001')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: dict.code })).toHaveValue('#vvm-seed0001');
    expect(screen.queryByText(dict.idle)).not.toBeInTheDocument();
  });

  it.each(locales)('%s: the not-found state keeps the code in the field only, and links to Support', async (locale) => {
    const t = getDictionary(locale).tracking;
    mockedFetchViaSelf.mockResolvedValue(json({ ok: false, error: { code: 'not_found', message: 'x' } }, 404));
    await renderPage(' 2222 ', locale);

    expect(screen.getByRole('heading', { level: 2, name: t.notFoundTitle })).toBeInTheDocument();
    expect(screen.getByText(t.notFoundBody)).toBeInTheDocument();
    expect(screen.queryByText(/2222/)).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: t.code })).toHaveValue('2222');

    const href = screen.getByRole('link', { name: t.contactSupport }).getAttribute('href')!;
    expect(href).toBe(`/${locale}/support`);
    expect(resolveRoute(SEGMENT_ROOT, pathSegments(href, { stripLocale: true }))).toEqual({ viaDynamic: false });
  });

  it('fails, and does not read as "not found", when the lookup itself fails', async () => {
    mockedFetchViaSelf.mockResolvedValue(json({ ok: false, error: { code: 'internal', message: 'Down' } }, 500));
    await expect(renderPage('VVM-SEED0001')).rejects.toThrow('Down');
  });

  it('shows the code of the address when only the query changes, over the one typed before', async () => {
    mockedFetchViaSelf.mockImplementation(async () => json({ ok: false, error: { code: 'not_found', message: 'x' } }, 404));
    const { rerender } = await renderPage('1111');
    rerender(await page('2222'));
    expect(screen.getByRole('textbox', { name: dict.code })).toHaveValue('2222');
    rerender(await page());
    expect(screen.getByRole('textbox', { name: dict.code })).toHaveValue('');
  });

  it('reads the order again when it comes back after a cancel or a received (read-side guard, #417)', async () => {
    mockedFetchViaSelf.mockImplementation(async () => json({ ok: true, data: order }));
    const before = await renderPage('VVM-SEED0001');
    expect(nav.refresh).not.toHaveBeenCalled();
    before.unmount();
    // The member's own detail, where the order was cancelled.
    const detail = renderHook(() => useLiveOrder(order));
    act(() => detail.result.current[1]({ ...order, status: 'cancelled' }));
    detail.unmount();
    await renderPage('VVM-SEED0001');
    expect(nav.refresh).toHaveBeenCalledOnce();
  });

  it('treats a blank code as no code', async () => {
    await renderPage('   ');
    expect(screen.getByText(dict.idle)).toBeInTheDocument();
    expect(mockedFetchViaSelf).not.toHaveBeenCalled();
  });

  it('draws no link under the form', async () => {
    await renderPage();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
