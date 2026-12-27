import { describe, it, expect, vi, afterEach, onTestFinished } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TvCarousel } from './tv-carousel';

/** Two clips of one lens share its name, picture, tags and page: only `id` tells them apart. */
describe('TvCarousel', () => {
  afterEach(() => vi.restoreAllMocks());

  it('keys clips by identity when two show the same product', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const clip = { video: '/videos/tv-1.webm', poster: '/images/products-home/tv-1.jpg', lensImage: '/l.png', name: 'Aqua Daily', tags: [{ label: '1 ngày' }], href: '/vi/product/aqua' };

    render(
      <TvCarousel
        title="VIVIMOON TV"
        subtitle="Xem chi tiết lens"
        labels={{ previous: 'Trước', next: 'Sau', goToSlide: 'Tới {n}', carousel: 'băng chuyền', slide: 'slide' }}
        playLabel="Phát video: {name}"
        items={[{ id: 'a', ...clip }, { id: 'b', ...clip }]}
      />,
    );

    expect(consoleError.mock.calls.flat().join(' ')).not.toMatch(/same key/i);
    expect(screen.getAllByRole('button', { name: 'Phát video: Aqua Daily' })).toHaveLength(2);
  });

  it('plays one clip at a time: starting another puts the first back to its poster', () => {
    const clip = { poster: '/p.jpg', lensImage: '/l.png', tags: [], href: '/vi/product/x' };
    const { container } = render(
      <TvCarousel
        title="VIVIMOON TV"
        labels={{ previous: 'Trước', next: 'Sau', goToSlide: 'Tới {n}', carousel: 'băng chuyền', slide: 'slide' }}
        playLabel="Phát video: {name}"
        items={[{ ...clip, id: 'a', name: 'A', video: '/a.webm' }, { ...clip, id: 'b', name: 'B', video: '/b.webm' }]}
      />,
    );
    const playing = () => [...container.querySelectorAll('video')].map((v) => v.getAttribute('src'));
    fireEvent.click(screen.getByRole('button', { name: 'Phát video: A' }));
    expect(playing()).toEqual(['/a.webm']);
    fireEvent.click(screen.getByRole('button', { name: 'Phát video: B' }));
    expect(playing()).toEqual(['/b.webm']);
    expect(screen.getByRole('button', { name: 'Phát video: A' })).toBeInTheDocument();
  });

  it('pauses a playing clip when the page hides the row, so its sound does not go on unseen', () => {
    let resize = (_width: number) => {};
    vi.stubGlobal('ResizeObserver', class {
      constructor(private callback: (entries: { contentRect: { width: number } }[]) => void) {}
      observe(target: Element) { if (target instanceof HTMLVideoElement) resize = (width) => this.callback([{ contentRect: { width } }]); }
      unobserve() {}
      disconnect() {}
    });
    onTestFinished(() => { cleanup(); vi.unstubAllGlobals(); });
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    render(
      <TvCarousel
        title="VIVIMOON TV"
        labels={{ previous: 'Trước', next: 'Sau', goToSlide: 'Tới {n}', carousel: 'băng chuyền', slide: 'slide' }}
        playLabel="Phát video: {name}"
        items={[{ id: 'a', name: 'A', video: '/a.webm', poster: '/p.jpg', lensImage: '/l.png', tags: [], href: '/vi/product/x' }]}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Phát video: A' }));
    resize(240);
    expect(pause).not.toHaveBeenCalled();
    resize(0);
    expect(pause).toHaveBeenCalledOnce();
  });

  // The tint itself is measured in the browser by the stories; here, that the read's colours reach the tag.
  it('hands a tag the colours the read sends, and a tag without them none (#380)', () => {
    const clip = { id: 'a', poster: '/p.jpg', lensImage: '/l.png', name: 'Hazel', href: '/vi/product/hazel' };
    render(
      <TvCarousel
        title="VIVIMOON TV"
        subtitle="Xem chi tiết lens"
        labels={{ previous: 'Trước', next: 'Sau', goToSlide: 'Tới {n}', carousel: 'băng chuyền', slide: 'slide' }}
        playLabel="Phát video: {name}"
        items={[{ ...clip, tags: [{ label: '1 tháng' }, { label: 'Màu nâu', color: { text: '#6a5115', background: '#e8dfcd' } }] }]}
      />,
    );

    const tinted = screen.getByText('Màu nâu');
    expect(tinted.style.getPropertyValue('--tag-color')).toBe('#6a5115');
    expect(tinted.style.getPropertyValue('--tag-background')).toBe('#e8dfcd');
    expect(screen.getByText('1 tháng').getAttribute('style')).toBeNull();
  });
});
