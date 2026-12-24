import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { ProductGrid } from './product-grid';

const { track } = vi.hoisted(() => ({ track: vi.fn() }));
vi.mock('@/lib/analytics/analytics', () => ({ track }));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
}));

const grid = (count: number, listId = 'all-lenses', from = 0) => <ProductGrid products={products.slice(from, count)} locale="vi" dict={getDictionary('vi')} listId={listId} />;

describe('ProductGrid’s view_item_list', () => {
  beforeEach(() => track.mockClear());

  it('is sent once for the same lenses, also when a refresh of the page brings them in a new array', () => {
    const { rerender } = render(grid(3));
    rerender(grid(3));
    expect(track).toHaveBeenCalledOnce();
    expect(track.mock.lastCall![0]).toMatchObject({ name: 'view_item_list', params: { item_list_id: 'all-lenses' } });
  });

  it('is sent once for the same Search, also when a refresh brings its lenses in a new array', () => {
    const search = () => <ProductGrid products={products.slice(0, 3)} locale="vi" dict={getDictionary('vi')} listId="search" viewKey="gray" />;
    const { rerender } = render(search());
    rerender(search());
    expect(track).toHaveBeenCalledOnce();
  });

  // The quiz card's X lets a ninth lens in; a heart taken off on Favorites lets one out.
  it.each([['a lens joins', 8, 9], ['a lens leaves', 8, 7]])('is sent once when %s the list in place, and again when it goes back', (_, before, after) => {
    const { rerender } = render(grid(before));
    rerender(grid(after));
    rerender(grid(before));
    expect(track).toHaveBeenCalledOnce();
  });

  it('is sent again for another page of the same list, also one that shares a lens with the last', () => {
    const { rerender } = render(grid(4));
    rerender(grid(8, 'all-lenses', 4));
    rerender(grid(12, 'all-lenses', 7));
    expect(track).toHaveBeenCalledTimes(3);
    expect(track.mock.lastCall![0].params.items).toHaveLength(5);
  });

  it('is measured against the lenses last shown, not the first ones', () => {
    const { rerender } = render(grid(4));
    rerender(grid(6));
    rerender(grid(6, 'all-lenses', 3)); // three of the six, two of them not among the first four
    expect(track).toHaveBeenCalledOnce();
  });

  it('a click on a card names the lens and its list (select_item)', () => {
    const { container } = render(grid(3));
    const link = container.querySelectorAll('a[aria-hidden="true"]')[1];
    link.addEventListener('click', (e) => e.preventDefault());
    fireEvent.click(link);
    expect(track).toHaveBeenCalledTimes(2);
    expect(track.mock.lastCall![0]).toMatchObject({ name: 'select_item', params: { item_list_id: 'all-lenses', items: [{ item_name: products[1].name }] } });
  });

  it('is sent again for another list, whatever lenses they share', () => {
    const { rerender } = render(grid(3));
    rerender(grid(4, 'sale'));
    rerender(grid(3));
    expect(track).toHaveBeenCalledTimes(3);
  });

  it('counts no empty list, and the page that follows one emptied in place', () => {
    const { rerender } = render(grid(1));
    rerender(grid(0));
    expect(track).toHaveBeenCalledOnce();
    rerender(grid(5, 'all-lenses', 1));
    expect(track).toHaveBeenCalledTimes(2);
  });
});
