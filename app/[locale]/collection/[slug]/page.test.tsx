import { describe, it, expect, vi, beforeEach } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import CollectionPage from './page';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { LISTING_PAGE_SIZE } from '@/lib/api/schemas/catalog';

let search = '';
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/vi/collection/all-lenses',
  useSearchParams: () => new URLSearchParams(search),
}));

type SearchParams = Record<string, string | string[] | undefined>;

/** The page as the server renders it at an address, with the real dictionary and the mock catalog. */
async function open(address: string, locale: 'vi' | 'en' = 'vi') {
  cleanup();
  const url = new URL(address, 'https://vivimoon.test');
  search = url.search;
  const slug = url.pathname.split('/collection/')[1];
  const searchParams: SearchParams = Object.fromEntries(url.searchParams);
  return render(await CollectionPage({
    params: Promise.resolve({ locale, slug }),
    searchParams: Promise.resolve(searchParams),
  }));
}

/** The lens names the grid shows, in order. */
const gridNames = (all: { name: string }[]) => all.map((p) => p.name);
const shownNames = async () => {
  const { products } = (await mockCatalog.getListing())!;
  return products.filter((p) => screen.queryAllByText(p.name).length > 0).map((p) => p.name);
};

describe('the product list page (spec #365, #368)', () => {
  beforeEach(() => {
    search = '';
  });

  it('shows the first page of 8 lenses in the default order', async () => {
    await open('/vi/collection/all-lenses');
    const { products } = (await mockCatalog.getListing())!;
    expect(products).toHaveLength(LISTING_PAGE_SIZE);
    expect(await shownNames()).toEqual(gridNames(products));
  });

  it.each(locales)('draws the kit’s Pagination with each number a link, followed to the page it names (%s)', async (locale) => {
    const dict = getDictionary(locale);
    const { total } = (await mockCatalog.getListing())!;
    const pages = Math.ceil(total / LISTING_PAGE_SIZE);
    await open(`/${locale}/collection/all-lenses?sort=price-asc`, locale);
    const nav = screen.getByRole('navigation', { name: dict.collection.pagination.label });
    const numbers = within(nav).getAllByRole('link').filter((a) => /^\d+$/.test(a.textContent ?? ''));
    expect(numbers.map((a) => a.textContent)).toEqual(Array.from({ length: pages }, (_, i) => String(i + 1)));
    expect(numbers[0]).toHaveAttribute('aria-current', 'page');
    expect(numbers[0]).toHaveAttribute('href', `/${locale}/collection/all-lenses?sort=price-asc`);

    for (const link of numbers.slice(1)) {
      const href = link.getAttribute('href')!;
      const n = Number(link.textContent);
      expect(href).toBe(`/${locale}/collection/all-lenses?sort=price-asc&page=${n}`);
      await open(href, locale);
      const expected = (await mockCatalog.getListing({ sort: 'price-asc', page: n }))!.products;
      const current = within(screen.getByRole('navigation', { name: dict.collection.pagination.label }))
        .getByRole('link', { current: 'page' });
      expect(current).toHaveTextContent(String(n));
      for (const p of expected) expect(screen.getAllByText(p.name).length, p.name).toBeGreaterThan(0);
    }
  });

  it('names the arrows and greys the one with nowhere to go', async () => {
    const dict = getDictionary('vi');
    await open('/vi/collection/all-lenses?page=2');
    expect(screen.getByRole('link', { name: dict.collection.pagination.previous })).toHaveAttribute('href', '/vi/collection/all-lenses');
    expect(screen.getByRole('link', { name: dict.collection.pagination.next })).toHaveAttribute('href', '/vi/collection/all-lenses?page=3');
    await open('/vi/collection/all-lenses');
    expect(screen.getByRole('link', { name: dict.collection.pagination.previous })).toHaveAttribute('aria-disabled', 'true');
  });

  it('opens a page past the end on the last page', async () => {
    const { total } = (await mockCatalog.getListing())!;
    const last = Math.ceil(total / LISTING_PAGE_SIZE);
    await open('/vi/collection/all-lenses?page=99');
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent(String(last));
  });

  it('reads a malformed page, and the old show and price params, as nothing', async () => {
    const { products } = (await mockCatalog.getListing())!;
    await open('/vi/collection/all-lenses?page=abc&show=24&minPrice=1&maxPrice=2&quiz=experience-never');
    expect(await shownNames()).toEqual(gridNames(products));
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent('1');
  });

  it('draws no pagination when the list fits one page', async () => {
    await open('/vi/collection/all-lenses?color=vivid');
    expect(screen.queryByRole('navigation', { name: getDictionary('vi').collection.pagination.label })).not.toBeInTheDocument();
  });

  it('narrows the grid by a filter from the read, and shows its chip', async () => {
    const { groups } = (await mockCatalog.getListing())!;
    const occasion = groups.find((g) => g.id === 'occasion')!.options[3];
    await open(`/vi/collection/all-lenses?occasion=${occasion.id}`);
    const { products } = (await mockCatalog.getListing({ occasion: occasion.id }))!;
    for (const p of products) expect(screen.getAllByText(p.name).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: new RegExp(occasion.label.vi) , pressed: true })).toBeInTheDocument();
  });

  it('shows no count beside a filter option', async () => {
    await open('/vi/collection/all-lenses');
    expect(screen.queryByText(/^\(\d+\)$/)).not.toBeInTheDocument();
  });

  it('offers a way out of an empty filtered list that keeps the power and sort', async () => {
    await open('/vi/collection/all-lenses?color=vivid&price=over-500k&sort=newest&rx=-1,-1');
    const dict = getDictionary('vi');
    expect(screen.getByText(dict.collection.noResults)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: dict.collection.showAll })).toHaveAttribute(
      'href', '/vi/collection/all-lenses?sort=newest&rx=-1%2C-1',
    );
  });

  it('keeps ?q= as before: the search heading and its results', async () => {
    const dict = getDictionary('vi');
    await open('/vi/collection/all-lenses?q=nâu');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('nâu');
    const { products } = (await mockCatalog.getListing({ q: 'nâu' }))!;
    for (const p of products) expect(screen.getAllByText(p.name).length).toBeGreaterThan(0);
    await open('/vi/collection/all-lenses?q=zzzz');
    expect(screen.getByText(new RegExp(dict.search.breadcrumb))).toBeInTheDocument();
  });

  it('404s an unknown Collection', async () => {
    await expect(open('/vi/collection/ghost')).rejects.toThrow();
  });
});
