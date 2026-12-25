import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import userEvent from '@testing-library/user-event';
import { layOutSlides } from '@/tests/lay-out-slides';
import { LensViewer } from './lens-viewer';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { en } from '@/lib/i18n/dictionaries/en';

const images = ['/a.jpg', '/b.jpg', '/c.jpg', '/d.jpg'];
/** The one picture a screen reader finds: the others are out of sight. */
const mainImage = () => within(screen.getByTestId('lens-viewer-main')).getByRole('img');
const allImages = () => [...screen.getByTestId('lens-viewer-main').querySelectorAll('img')];

function renderViewer(pictures = images) {
  return render(<LensViewer images={pictures} alt="Honey Choco" common={en.common} />);
}

beforeEach(layOutSlides);
afterEach(() => vi.restoreAllMocks());

/** Spec #384, "The product page: top": the gallery holds the lens's `images` only. The swipe itself is in the stories. */
describe('LensViewer', () => {
  it("shows the lens's first picture, with one thumbnail per picture and the counter", () => {
    renderViewer();
    expect(mainImage().getAttribute('src')).toContain(encodeURIComponent('/a.jpg'));
    expect(screen.getAllByRole('button', { name: /^Image \d/ })).toHaveLength(4);
    expect(screen.getByText('1/4')).toBeInTheDocument();
  });

  it('walks the pictures with the arrows, round the ends', async () => {
    renderViewer();
    await userEvent.click(screen.getByRole('button', { name: en.common.previous }));
    expect(mainImage().getAttribute('src')).toContain(encodeURIComponent('/d.jpg'));
    expect(screen.getByText('4/4')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: en.common.next }));
    expect(mainImage().getAttribute('src')).toContain(encodeURIComponent('/a.jpg'));
  });

  it('shows the picture whose thumbnail is pressed, and marks it current', async () => {
    renderViewer();
    const second = screen.getByRole('button', { name: 'Image 2: Honey Choco' });
    await userEvent.click(second);
    expect(mainImage().getAttribute('src')).toContain(encodeURIComponent('/b.jpg'));
    expect(second).toHaveAttribute('aria-current', 'true');
    expect(screen.getByText('2/4')).toBeInTheDocument();
    // From the thumbnail, the arrow keys walk on.
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: 'Image 3: Honey Choco' })).toHaveAttribute('aria-current', 'true');
  });

  it.each(locales)('names itself after the lens and each picture by its place, in %s', (locale) => {
    const { common } = getDictionary(locale);
    render(<LensViewer images={images} alt="Honey Choco" common={common} />);
    expect(screen.getByRole('region', { name: 'Honey Choco' })).toHaveAttribute('aria-roledescription', common.carousel);
    const slides = screen.getAllByRole('group', { hidden: true });
    expect(slides.map((slide) => slide.getAttribute('aria-label'))).toEqual(['1/4', '2/4', '3/4', '4/4']);
    for (const slide of slides) expect(slide).toHaveAttribute('aria-roledescription', common.slide);
    expect(screen.getAllByRole('group')).toEqual([slides[0]]);
  });

  it('slides the pictures alone: the counter and the arrows lie outside them', () => {
    renderViewer();
    const slides = screen.getByTestId('lens-viewer-main').querySelector('[data-slot="carousel-content"]');
    for (const still of [screen.getByText('1/4'), screen.getByRole('button', { name: en.common.next })]) {
      expect(screen.getByTestId('lens-viewer-main')).toContainElement(still);
      expect(slides).not.toContainElement(still);
    }
  });

  it('loads its first picture alone, then those a swipe away, then those beside the one in view', async () => {
    const eager = () => allImages().map((image) => image.getAttribute('loading') === 'eager');
    const page = document.createElement('div');
    page.innerHTML = renderToString(<LensViewer images={images} alt="Honey Choco" common={en.common} />);
    expect([...page.querySelectorAll('[data-testid="lens-viewer-main"] img')].map((image) => image.getAttribute('loading'))).toEqual(['eager', 'lazy', 'lazy', 'lazy']);

    renderViewer();
    expect(eager()).toEqual([true, false, false, false]);
    fireEvent.load(allImages()[0]);
    await vi.waitFor(() => expect(eager()).toEqual([true, true, false, true]));
    await userEvent.click(screen.getByRole('button', { name: en.common.next }));
    expect(eager()[2]).toBe(true);
  });

  it('has no view tabs, video slide or tone chips', () => {
    renderViewer();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { pressed: true })).not.toBeInTheDocument();
  });

  it('draws no arrows and no thumbnails for a lens with one picture, and nothing to swipe', () => {
    renderViewer(['/a.jpg']);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('1/1')).toBeInTheDocument();
    // Embla off: it takes no finger and puts no place on the row.
    expect(screen.getByRole('group').parentElement!.style.transform).toBe('');
  });
});
