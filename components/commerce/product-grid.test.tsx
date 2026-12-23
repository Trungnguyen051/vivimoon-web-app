import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { ProductGrid } from './product-grid';

const { track } = vi.hoisted(() => ({ track: vi.fn() }));
vi.mock('@/lib/analytics/analytics', () => ({ track }));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
}));

const grid = (count: number, listId = 'all-lenses') => <ProductGrid products={products.slice(0, count)} locale="vi" dict={getDictionary('vi')} listId={listId} />;

describe('ProductGrid’s view_item_list', () => {
  beforeEach(() => track.mockClear());

  it('is sent once for the same lenses, also when a refresh of the page brings them in a new array', () => {
    const { rerender } = render(grid(3));
    rerender(grid(3));
    expect(track).toHaveBeenCalledOnce();
    expect(track.mock.lastCall![0]).toMatchObject({ name: 'view_item_list', params: { item_list_id: 'all-lenses' } });
  });

  it('is sent again for other lenses, and for another list', () => {
    const { rerender } = render(grid(3));
    rerender(grid(4));
    rerender(grid(4, 'sale'));
    rerender(grid(3));
    expect(track).toHaveBeenCalledTimes(4);
  });
});
