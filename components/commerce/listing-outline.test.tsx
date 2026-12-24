import { expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import Loading from '@/app/[locale]/collection/[slug]/loading';

const { track } = vi.hoisted(() => ({ track: vi.fn() }));
vi.mock('@/lib/analytics/analytics', () => ({ track }));

it('a Listing’s loading screen draws its outline and sends no event: only the list that follows is counted as seen (spec #585)', () => {
  const { container, rerender } = render(<Loading />);
  rerender(<Loading />);
  expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(20);
  expect(track).not.toHaveBeenCalled();
});
