import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { ProductCard } from './product-card';
import { LensViewer } from './lens-viewer';
import type { Product } from '@/lib/types';
import { vi as viDict } from '@/lib/i18n/dictionaries/vi';

/** jsdom runs no view transition, so the boundary is drawn as a box that shows the name it would give. */
vi.mock('react', async (original) => ({
  ...(await original<typeof import('react')>()),
  ViewTransition: ({ name, share, children }: { name?: string; share?: string; children: ReactNode }) => (
    <div data-testid="view-transition" data-name={name ?? ''} data-share={share}>{children}</div>
  ),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/vi/collection/all-lenses',
}));

const sandkiss = {
  id: 'p-sandkiss', slug: 'sandkiss', name: 'Sandkiss', brandId: 'v', brandName: 'Vivimoon',
  productLine: 'coMau', replacement: 'monthly', description: '', images: ['/a.jpg'], badges: [],
  specs: { material: 'Hydrogel', waterContent: '', baseCurve: '', diameter: '14.2mm', graphicDiameter: '13.3mm', origin: '' },
  requiresRx: true, powers: [],
  variants: [{ id: 'v1', sku: 'S1', price: 95_000, currency: 'VND', stock: 5 }],
  rating: 4.9, reviewCount: 3, soldCount: 3200,
} satisfies Product;

const names = () => screen.queryAllByTestId('view-transition').map((box) => box.dataset.name).filter(Boolean);

/** Spec #384, "The card picture morph". The morph itself is checked by hand in a browser (evidence). */
describe('the card picture morph', () => {
  it('gives the shared name to the clicked card alone, never to a second card of the same lens', () => {
    render(
      <>
        <section aria-label="first"><ProductCard product={sandkiss} locale="vi" dict={viDict} /></section>
        <section aria-label="second"><ProductCard product={sandkiss} locale="vi" dict={viDict} /></section>
      </>,
    );
    expect(names()).toEqual([]);

    const second = within(screen.getByRole('region', { name: 'second' }));
    fireEvent.click(second.getByRole('link', { name: 'Sandkiss' }), { button: 0 });

    expect(names()).toEqual(['product-picture-p-sandkiss']);
    const named = screen.getAllByTestId('view-transition').find((box) => box.dataset.name);
    expect(screen.getByRole('region', { name: 'second' })).toContainElement(named!);
    expect(named!.querySelector('img')).not.toBeNull();
  });

  it('leaves the name off on a new-tab click, which opens the lens without leaving the list', () => {
    render(<ProductCard product={sandkiss} locale="vi" dict={viDict} />);
    fireEvent.click(screen.getByRole('link', { name: 'Sandkiss' }), { button: 0, metaKey: true });
    fireEvent.click(screen.getByRole('link', { name: 'Sandkiss' }), { button: 0, ctrlKey: true });
    expect(names()).toEqual([]);
  });

  it('leaves the name off when the click is not on a link (the heart, quick add)', () => {
    render(<ProductCard product={sandkiss} locale="vi" dict={viDict} />);
    fireEvent.click(screen.getByRole('button', { name: 'Thêm Sandkiss vào yêu thích' }));
    expect(names()).toEqual([]);
  });

  it("gives the product page's main picture the same name, in the shared class", () => {
    render(<LensViewer productId="p-sandkiss" images={['/a.jpg', '/b.jpg']} alt="Sandkiss" common={viDict.common} />);
    const box = screen.getByTestId('view-transition');
    expect(box.dataset.name).toBe('product-picture-p-sandkiss');
    expect(box.dataset.share).toBe('picture-morph');
    expect(within(screen.getByTestId('lens-viewer-main')).getByTestId('view-transition')).toContainElement(
      within(screen.getByTestId('lens-viewer-main')).getByRole('img'),
    );
  });

  /** Spec #585: the card's own picture, already loaded, stands under the big one until that has arrived. */
  it("puts the tapped card's picture under the product page's, and only for that lens", () => {
    render(<ProductCard product={sandkiss} locale="vi" dict={viDict} image="/eye.jpg" />);
    const small = screen.getByRole('link', { name: 'Sandkiss' }).closest('[class*="shadow-card"]')!.querySelector('img')!;
    Object.defineProperty(small, 'currentSrc', { value: 'http://localhost/eye-640.jpg' });
    fireEvent.click(screen.getByRole('link', { name: 'Sandkiss' }), { button: 0 });

    const pictures = (productId: string) => {
      const { container, unmount } = render(<LensViewer productId={productId} images={['/a.jpg']} alt="Sandkiss" common={viDict.common} />);
      const sources = [...container.querySelectorAll('img')].map((picture) => picture.getAttribute('src'));
      unmount();
      return sources;
    };
    // The big one first: the flight to the cart takes the first picture it finds.
    expect(pictures('p-sandkiss')).toEqual([expect.stringContaining(encodeURIComponent('/a.jpg')), 'http://localhost/eye-640.jpg']);
    expect(pictures('p-other')).toEqual([expect.stringContaining(encodeURIComponent('/a.jpg'))]);

    // It lies in the first slide, so it leaves with it: under the row it would show beside a swiped picture.
    const { container } = render(<LensViewer productId="p-sandkiss" images={['/a.jpg', '/b.jpg']} alt="Sandkiss" common={viDict.common} />);
    expect(container.querySelector('img[src="http://localhost/eye-640.jpg"]')!.closest('[data-slot="carousel-item"]')).toHaveAttribute('aria-label', '1/2');
  });
});
