import { expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import Loading from '@/app/[locale]/collection/[slug]/loading';
import { markFiltersHidden } from '@/lib/products/listing-marks';

const { track } = vi.hoisted(() => ({ track: vi.fn() }));
vi.mock('@/lib/analytics/analytics', () => ({ track }));
vi.mock('next/headers', () => import('@/tests/browser-cookies'));

it('a Listing’s loading screen draws its outline and sends no event: only the list that follows is counted as seen (spec #585)', async () => {
  const { container, rerender } = render(await Loading());
  rerender(await Loading());
  expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(20);
  expect(track).not.toHaveBeenCalled();
});

it('has the filters hidden in the server’s own HTML already, as the list that follows has (ADR 0036)', async () => {
  expect(renderToString(await Loading())).toContain('data-filters="shown"');
  markFiltersHidden(true);
  expect(renderToString(await Loading())).toContain('data-filters="hidden"');
});
