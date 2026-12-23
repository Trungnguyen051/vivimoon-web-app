import { describe, it, expect, vi } from 'vitest';

const redirect = vi.fn((to: string) => { throw new Error(`redirect ${to}`); });
vi.mock('next/navigation', () => ({ redirect, notFound: () => { throw new Error('not found'); } }));
const order = { code: 'VVM-ABC123', status: 'cancelled', lines: [], payment: { method: 'qr', status: 'pending' } };
vi.mock('@/lib/api/server-fetch', () => ({
  fetchViaSelf: async () => new Response(JSON.stringify({ ok: true, data: order }), { status: 200 }),
}));

const { default: SuccessPage, generateMetadata } = await import('./page');

describe('Success page', () => {
  it('sends a cancelled order to the cart instead of thanking the shopper for it', async () => {
    await expect(SuccessPage({ params: Promise.resolve({ locale: 'vi' }), searchParams: Promise.resolve({ code: 'VVM-ABC123' }) })).rejects.toThrow('redirect /vi/cart');
  });

  it('keeps the code out of the Referer header, and the page out of search engines', async () => {
    expect(await generateMetadata({ params: Promise.resolve({ locale: 'vi' }) })).toEqual({
      title: 'Đặt hàng thành công!', referrer: 'no-referrer', robots: { index: false, follow: false },
    });
  });
});
