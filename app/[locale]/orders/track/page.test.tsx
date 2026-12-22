import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { fetchViaSelf } from '@/lib/api/server-fetch';
import type { Order } from '@/lib/api/schemas/orders';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { pathSegments, resolveRoute, SEGMENT_ROOT } from '@/tests/route-tree';
import TrackOrderPage, { metadata } from './page';

vi.mock('@/lib/api/server-fetch', () => ({ fetchViaSelf: vi.fn() }));
const mockedFetchViaSelf = vi.mocked(fetchViaSelf);

const session = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock('@/lib/auth/cookie', () => ({ readSessionUserId: async () => session.userId }));

vi.mock('next/navigation', () => ({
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

async function renderPage(code?: string, locale: Locale = 'vi') {
  return render(
    await TrackOrderPage({
      params: Promise.resolve({ locale }),
      searchParams: Promise.resolve(code === undefined ? {} : { code }),
    }),
  );
}

describe('Track Order page (Order Lookup)', () => {
  beforeEach(() => { mockedFetchViaSelf.mockReset(); session.userId = null; });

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

  it('keeps the code out of the Referer header', () => {
    expect(metadata.referrer).toBe('no-referrer');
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

  it('treats a blank code as no code', async () => {
    await renderPage('   ');
    expect(screen.getByText(dict.idle)).toBeInTheDocument();
    expect(mockedFetchViaSelf).not.toHaveBeenCalled();
  });

  it('draws no link under the form, for a signed-in member too', async () => {
    session.userId = 'u-001';
    await renderPage();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
