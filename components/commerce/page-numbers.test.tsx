import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { PageNumbers } from './page-numbers';

const dict = getDictionary('en');
const t = dict.collection.pagination;

/** The row between the arrows as it reads on screen. */
function row(page: number, pageCount: number): string {
  const { unmount } = render(<PageNumbers page={page} pageCount={pageCount} hrefFor={(n) => `?page=${n}`} dict={dict} />);
  const text = [...screen.getByRole('navigation', { name: t.label }).querySelectorAll('li')].map((li) => li.textContent).filter(Boolean).join(' ');
  unmount();
  return text;
}

describe('PageNumbers — which numbers show (#493)', () => {
  it('draws every number up to seven pages, on every page', () => {
    for (let count = 2; count <= 7; count++) {
      for (let page = 1; page <= count; page++) expect(row(page, count)).toBe(Array.from({ length: count }, (_, i) => i + 1).join(' '));
    }
  });

  it.each([
    [1, 14, '1 2 3 ... 12 13 14'], // as the frames draw it (`1098:70980`, `1253:43419`)
    [1, 9, '1 2 3 ... 7 8 9'],
    [5, 9, '1 ... 4 5 6 ... 9'],
    [9, 9, '1 2 3 ... 7 8 9'],
    [3, 20, '1 2 3 4 ... 20'],
    [4, 20, '1 2 3 4 5 ... 20'], // a "..." never stands for one page: its number takes the same place
    [10, 20, '1 ... 9 10 11 ... 20'],
    [17, 20, '1 ... 16 17 18 19 20'],
    [19, 20, '1 2 3 ... 18 19 20'],
    [1, 100, '1 2 3 ... 98 99 100'],
    [50, 100, '1 ... 49 50 51 ... 100'],
    [98, 100, '1 ... 97 98 99 100'],
  ])('page %i of %i reads "%s"', (page, count, expected) => expect(row(page, count)).toBe(expected));

  it('keeps the first, last, current and its neighbours in every long list, in at most seven places', () => {
    for (const count of [8, 9, 20, 100]) {
      for (let page = 1; page <= count; page++) {
        const places = row(page, count).split(' ');
        for (const n of [1, page - 1, page, page + 1, count]) if (n >= 1 && n <= count) expect(places, `page ${page} of ${count}`).toContain(String(n));
        expect(places.length, `page ${page} of ${count}`).toBeLessThanOrEqual(7);
      }
    }
  });

  it('hides each "…" and its list item from screen readers, and keeps the numbers links', () => {
    render(<PageNumbers page={10} pageCount={20} hrefFor={(n) => `?page=${n}`} dict={dict} />);
    const nav = within(screen.getByRole('navigation', { name: t.label }));
    expect(nav.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['', '1', '9', '10', '11', '20', '']);
    expect(nav.getByRole('link', { current: 'page' })).toHaveTextContent('10');
    expect(nav.getByRole('link', { name: '11' })).toHaveAttribute('href', '?page=11');
  });
});
