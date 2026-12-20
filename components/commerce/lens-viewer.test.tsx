import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LensViewer } from './lens-viewer';
import { en } from '@/lib/i18n/dictionaries/en';

const images = ['/a.jpg', '/b.jpg', '/c.jpg'];
const mainImage = () => within(screen.getByTestId('lens-viewer-main')).getByRole('img');

function renderViewer(pictures = images) {
  return render(<LensViewer images={pictures} alt="Honey Choco" common={en.common} />);
}

/** Spec #384, "The product page: top": the gallery holds the lens's `images` only. */
describe('LensViewer', () => {
  it("shows the lens's first picture, with one thumbnail per picture and the counter", () => {
    renderViewer();
    expect(mainImage().getAttribute('src')).toContain(encodeURIComponent('/a.jpg'));
    expect(screen.getAllByRole('button', { name: /^Image \d/ })).toHaveLength(3);
    expect(screen.getByText('1/3')).toBeInTheDocument();
  });

  it('walks the pictures with the arrows, round the ends', async () => {
    renderViewer();
    await userEvent.click(screen.getByRole('button', { name: en.common.previous }));
    expect(mainImage().getAttribute('src')).toContain(encodeURIComponent('/c.jpg'));
    expect(screen.getByText('3/3')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: en.common.next }));
    expect(mainImage().getAttribute('src')).toContain(encodeURIComponent('/a.jpg'));
  });

  it('shows the picture whose thumbnail is pressed, and marks it current', async () => {
    renderViewer();
    const second = screen.getByRole('button', { name: 'Image 2: Honey Choco' });
    await userEvent.click(second);
    expect(mainImage().getAttribute('src')).toContain(encodeURIComponent('/b.jpg'));
    expect(second).toHaveAttribute('aria-current', 'true');
    expect(screen.getByText('2/3')).toBeInTheDocument();
  });

  it('has no view tabs, video slide or tone chips', () => {
    renderViewer();
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { pressed: true })).not.toBeInTheDocument();
  });

  it('draws no arrows and no thumbnails for a lens with one picture', () => {
    renderViewer(['/a.jpg']);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('1/1')).toBeInTheDocument();
  });
});
