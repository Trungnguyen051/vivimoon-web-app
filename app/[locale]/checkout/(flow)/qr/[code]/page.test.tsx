import { describe, it, expect, vi } from 'vitest';

const redirect = vi.fn((to: string) => { throw new Error(`redirect ${to}`); });
vi.mock('next/navigation', async (orig) => ({ ...(await orig<typeof import('next/navigation')>()), redirect, notFound: () => { throw new Error('not found'); } }));
const order = { code: 'VVM-ABC123', status: 'cancelled', lines: [], payment: { method: 'qr', status: 'pending' } };
const fetchViaSelf = vi.fn(async () => new Response(JSON.stringify({ ok: true, data: order }), { status: 200 }));
vi.mock('@/lib/api/server-fetch', () => ({ fetchViaSelf }));

const { default: QrTransferPage, generateMetadata } = await import('./page');

describe('QR page', () => {
  it('sends a cancelled order back to the cart instead of showing its code again', async () => {
    await expect(QrTransferPage({ params: Promise.resolve({ locale: 'vi', code: 'VVM-ABC123' }) })).rejects.toThrow('redirect /vi/cart');
  });

  it('keeps the code out of the Referer header, and the page out of search engines', async () => {
    expect(await generateMetadata({ params: Promise.resolve({ locale: 'vi', code: 'VVM-ABC123' }) })).toEqual({
      title: 'Thanh toán', referrer: 'no-referrer', robots: { index: false, follow: false },
    });
  });

  it('keeps both when the order cannot be read: the code is still in the address of the error page', async () => {
    fetchViaSelf.mockResolvedValueOnce(Response.json({ ok: false, error: { code: 'server', message: 'down' } }, { status: 500 }));
    expect(await generateMetadata({ params: Promise.resolve({ locale: 'vi', code: 'VVM-ABC123' }) }))
      .toMatchObject({ referrer: 'no-referrer', robots: { index: false, follow: false } });
  });
});
