import { describe, it, expect, vi } from 'vitest';

const redirect = vi.fn((to: string) => { throw new Error(`redirect ${to}`); });
vi.mock('next/navigation', () => ({ redirect, notFound: () => { throw new Error('not found'); } }));
const order = { code: 'VVM-ABC123', status: 'cancelled', lines: [], payment: { method: 'qr', status: 'pending' } };
vi.mock('@/lib/api/server-fetch', () => ({
  fetchViaSelf: async () => new Response(JSON.stringify({ ok: true, data: order }), { status: 200 }),
}));

const { default: QrTransferPage } = await import('./page');

describe('QR page', () => {
  it('sends a cancelled order back to the cart instead of showing its code again', async () => {
    await expect(QrTransferPage({ params: Promise.resolve({ locale: 'vi', code: 'VVM-ABC123' }) })).rejects.toThrow('redirect /vi/cart');
  });
});
