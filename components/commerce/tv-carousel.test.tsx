import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TvCarousel } from './tv-carousel';

/** Two clips of one lens share its name, picture, tags and page: only `id` tells them apart. */
describe('TvCarousel', () => {
  afterEach(() => vi.restoreAllMocks());

  it('keys clips by identity when two show the same product', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const clip = { video: '/videos/tv-1.webm', poster: '/images/products-home/tv-1.jpg', lensImage: '/l.png', name: 'Aqua Daily', tags: ['1 ngày'], href: '/vi/product/aqua' };

    render(
      <TvCarousel
        title="VIVIMOON TV"
        subtitle="Xem chi tiết lens"
        labels={{ previous: 'Trước', next: 'Sau', goToSlide: 'Tới {n}' }}
        playLabel="Phát video: {name}"
        items={[{ id: 'a', ...clip }, { id: 'b', ...clip }]}
      />,
    );

    expect(consoleError.mock.calls.flat().join(' ')).not.toMatch(/same key/i);
    expect(screen.getAllByRole('button', { name: 'Phát video: Aqua Daily' })).toHaveLength(2);
  });
});
