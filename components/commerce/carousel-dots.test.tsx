import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales } from '@/lib/i18n/config';
import { fill } from '@/lib/i18n/fill';
import { CarouselDots } from './carousel-dots';

describe('CarouselDots', () => {
  it.each(locales)('names each dot from the dictionary with its number in %s', (locale) => {
    const label = getDictionary(locale).common.goToSlide;
    render(<CarouselDots count={3} selected={1} onSelect={() => {}} label={label} tone="hero" />);
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label')))
      .toEqual([1, 2, 3].map((n) => fill(label, { n })));
  });

  it('marks the selected dot current and reports the one clicked', async () => {
    const onSelect = vi.fn();
    render(<CarouselDots count={3} selected={1} onSelect={onSelect} label="Slide {n}" tone="tv" />);
    expect(screen.getByRole('button', { name: 'Slide 2' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: 'Slide 1' })).toHaveAttribute('aria-current', 'false');
    await userEvent.click(screen.getByRole('button', { name: 'Slide 3' }));
    expect(onSelect).toHaveBeenCalledWith(2);
  });
});
