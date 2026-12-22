import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { LISTING_SORTS } from '@/lib/api/schemas/catalog';
import { SEARCH_SORTS } from '@/lib/api/schemas/search';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { ListingSort } from './listing-frame';

const dict = getDictionary('vi');

/**
 * The sort of a list of lenses, opened: the product list's six (`1253:54208`) and the search results' five
 * (`1336:33969`). Where it sits on each page is in Products/ProductListPage and Search/SearchPage.
 */
const meta = {
  title: 'Commerce/ListingSort',
  component: ListingSort,
  args: { dict },
  parameters: { nextjs: { appDirectory: true, navigation: { pathname: '/vi/collection/all-lenses' } } },
  /** Room for the open list, which is drawn over the page. */
  decorators: [(Story) => <div className="flex min-h-72 items-start"><Story /></div>],
  play: async ({ canvas, args, userEvent }) => {
    const box = canvas.getByRole('combobox', { name: dict.filters.sort });
    await expect(box).toHaveTextContent('Mặc định');
    await userEvent.click(box);
    const options = await screen.findAllByRole('option');
    await expect(options.map((o) => o.textContent)).toEqual((args.sorts ?? LISTING_SORTS).map((sort) => dict.filters.sorts[sort]));
    await waitFor(() => expect(options[0]).toHaveStyle({ backgroundColor: 'rgb(245, 245, 245)' }));
  },
} satisfies Meta<typeof ListingSort>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use on the product list: all six sorts, "Mặc định" first.
 * @summary The product list's sorts, open on desktop.
 */
export const ProductListDesktop: Story = { globals: { viewport: { value: 'desktop' } } };
/** @summary The product list's sorts, open on a phone: a dropdown there too, not a sheet. */
export const ProductListMobile: Story = { globals: { viewport: { value: 'mobile' } } };
const search: Story = {
  args: { sorts: SEARCH_SORTS },
  parameters: { nextjs: { navigation: { pathname: '/vi/search', query: { q: 'gray', tab: 'lens' } } } },
};
/**
 * Use on the search results' Lens tab: Search's own five sorts, without "% Giảm giá nhiều".
 * @summary Search's sorts, open on desktop.
 */
export const SearchDesktop: Story = { ...search, globals: { viewport: { value: 'desktop' } } };
/** @summary Search's sorts, open on a phone. */
export const SearchMobile: Story = { ...search, globals: { viewport: { value: 'mobile' } } };
