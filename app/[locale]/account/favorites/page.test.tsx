import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useSessionStore } from '@/features/session/session-store';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import FavoritesPage from './page';

const selfFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/server-fetch', () => ({ fetchViaSelf: selfFetch }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/vi/account/favorites',
  notFound: vi.fn(),
}));

/** The favourites page only receives the product card (spec #365): each saved lens is the shared card. */
describe('the favourites page', () => {
  it('shows each saved lens as the product card, with "Thêm vào giỏ" and "Chi tiết"', async () => {
    const saved = products.slice(0, 2);
    selfFetch.mockResolvedValue(new Response(JSON.stringify({ ok: true, data: saved })));
    render(await FavoritesPage({ params: Promise.resolve({ locale: 'vi' }) }));
    const dict = getDictionary('vi');
    for (const p of saved) {
      expect(screen.getByRole('link', { name: `${dict.collection.card.details} ${p.name}` })).toHaveAttribute('href', `/vi/product/${p.slug}`);
      expect(screen.getByRole('button', { name: `${dict.common.addToCart} ${p.name}` })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: fill(dict.favorites.addNamed, { name: p.name }) })).toBeInTheDocument();
    }
  });

  it('drops a lens from the grid once its heart goes off, and keeps the others', async () => {
    const [gone, kept] = products.slice(0, 2);
    const ok = (data: unknown) => Promise.resolve(new Response(JSON.stringify({ ok: true, data })));
    selfFetch.mockResolvedValue(new Response(JSON.stringify({ ok: true, data: [gone, kept] })));
    const fetchMock = vi.fn((_url: string, init?: RequestInit) => ok(init?.method === 'DELETE' ? null : [gone, kept]));
    vi.stubGlobal('fetch', fetchMock);
    useSessionStore.setState({ user: { id: 'u-001', name: 'Mai', phone: '0912345678' }, status: 'authenticated' });
    render(await FavoritesPage({ params: Promise.resolve({ locale: 'vi' }) }));
    const dict = getDictionary('vi');
    const heart = screen.getByRole('button', { name: fill(dict.favorites.addNamed, { name: gone.name }) });
    await waitFor(() => expect(heart).toHaveAttribute('aria-pressed', 'true'));
    await userEvent.click(heart);
    expect(fetchMock).toHaveBeenCalledWith(`/api/account/favorites/${gone.id}`, expect.objectContaining({ method: 'DELETE' }));
    await waitFor(() => expect(screen.queryByRole('link', { name: `${dict.collection.card.details} ${gone.name}` })).toBeNull());
    expect(screen.getByRole('link', { name: `${dict.collection.card.details} ${kept.name}` })).toBeInTheDocument();
    vi.unstubAllGlobals();
    useSessionStore.setState({ user: null, status: 'anonymous' });
  });
});
