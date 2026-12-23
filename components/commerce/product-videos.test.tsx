import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProductVideos } from './product-videos';
import { en } from '@/lib/i18n/dictionaries/en';
import { fill } from '@/lib/i18n/fill';

const t = en.pdp.videos;
const labels = { previous: 'Previous slide', next: 'Next slide', goToSlide: 'Go to slide {n}', carousel: 'carousel', slide: 'slide' };

/** The product page test plays the clips; here, what the page's mock never sends. */
describe('ProductVideos', () => {
  it('shows a clip with no video file as its poster, with no play control', () => {
    render(<ProductVideos videos={[{ id: 'v1', title: 'Look one', poster: '/p1.jpg' }]} lensName="Aqua" labels={labels} dict={t} />);
    expect(screen.getByText('Look one')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: fill(t.play, { title: 'Look one' }) })).not.toBeInTheDocument();
  });

  it('renders nothing for a product without videos', () => {
    const { container } = render(<ProductVideos videos={[]} lensName="Aqua" labels={labels} dict={t} />);
    expect(container).toBeEmptyDOMElement();
  });
});
