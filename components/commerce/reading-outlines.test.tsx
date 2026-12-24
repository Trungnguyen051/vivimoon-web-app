import { beforeEach, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { CARDS_PER_PAGE, ROWS_PER_STEP } from '@/lib/editorial/list-url';
import { SEARCH_PAGE_SIZES } from '@/lib/api/schemas/search';
import { ArticleOutline, EmptyTitledOutline, GuideOutline, KnowledgeOutline, PolicyOutline, SearchOutline } from './reading-outlines';

const { track, address } = vi.hoisted(() => ({ track: vi.fn(), address: { query: '' } }));
vi.mock('@/lib/analytics/analytics', () => ({ track }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(address.query) }));
beforeEach(() => { address.query = ''; });

it.each([SearchOutline, KnowledgeOutline, ArticleOutline, GuideOutline, PolicyOutline, EmptyTitledOutline])(
  '%o is hidden from screen readers and sends no event: only the page that follows is counted (spec #585)',
  (Outline) => {
    const { container, rerender } = render(<Outline />);
    rerender(<Outline />);
    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull();
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(track).not.toHaveBeenCalled();
  },
);

it.each(['all', 'lens', 'blog'] as const)('Search’s outline holds what the asked tab does: %s', (tab) => {
  address.query = `q=gray&tab=${tab}`;
  const { container } = render(<SearchOutline />);
  const inGrid = (columns: string) => container.querySelector(`[class*="${columns}"]`)?.children.length ?? 0;
  expect(inGrid('lg:grid-cols-4')).toBe(SEARCH_PAGE_SIZES[tab].lenses);
  expect(inGrid('md:grid-cols-2')).toBe(SEARCH_PAGE_SIZES[tab].articles);
});

it('the Knowledge outline has a page of cards and a step of rows, and on a phone no Makeup Looks while a Reading Theme narrows the list', () => {
  const { container, rerender } = render(<KnowledgeOutline />);
  expect(container.querySelector('.grid-cols-3')!.children).toHaveLength(CARDS_PER_PAGE);
  expect(container.querySelector('.divide-y')!.children).toHaveLength(ROWS_PER_STEP);
  const looks = container.querySelector('.bg-primary-1')!;
  expect(looks).not.toHaveClass('max-lg:hidden');
  address.query = 'theme=care';
  rerender(<KnowledgeOutline />);
  expect(looks).toHaveClass('max-lg:hidden');
});
