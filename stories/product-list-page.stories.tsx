import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import CollectionPage from '@/app/[locale]/collection/[slug]/page';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { CardView } from '@/lib/products/plp-card';

const dict = getDictionary('vi');
const PATH = '/vi/collection/all-lenses';

/**
 * The product list page as the server renders it, fed by the mock catalog: crumb, banner, the
 * filter column (desktop) or "Bộ lọc" (mobile), the toolbar, the grid of cards and the pages.
 * Desktop `1098:70787`, mobile `1253:43357`. The filter column, chips, sheet and power box keep
 * their earlier look here; later tickets restyle them.
 */
const meta = {
  title: 'Products/ProductListPage',
  parameters: { layout: 'fullscreen' },
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

/** The page at an address: the loader renders it, and the router hooks read the same params. */
const at = (query: Record<string, string>, viewport: 'desktop' | 'mobile'): Story => ({
  globals: { viewport: { value: viewport } },
  parameters: { nextjs: { appDirectory: true, navigation: { pathname: PATH, query } } },
  loaders: [async () => ({
    page: await CollectionPage({
      params: Promise.resolve({ locale: 'vi', slug: 'all-lenses' }),
      searchParams: Promise.resolve(query),
    }),
  })],
  render: (_, { loaded }) => <div>{loaded.page}</div>,
});

const view = (v: CardView, viewport: 'desktop' | 'mobile'): Story => ({
  ...at(v === 'closeUp' ? {} : { view: v }, viewport),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('tab', { selected: true })).toHaveTextContent(dict.collection.views[v]);
  },
});

const defaultPlay: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Tất cả mẫu lens');
  await expect(canvas.getByRole('combobox', { name: dict.filters.sort })).toHaveTextContent(dict.filters.sorts.default);
};

/** @summary The list as a shopper first opens it on desktop: filter column, Cận mắt pictures, three columns. */
export const DefaultDesktop: Story = { ...at({}, 'desktop'), play: defaultPlay };
/** @summary The list on a phone: "Bộ lọc" and the sort above the view tabs, two columns. */
export const DefaultMobile: Story = { ...at({}, 'mobile'), play: defaultPlay };

/** @summary Check the cards switch to the lens picture when "Lens" is chosen, on desktop. */
export const LensViewDesktop: Story = view('eye', 'desktop');
/** @summary Check the cards switch to the lens picture when "Lens" is chosen, on a phone. */
export const LensViewMobile: Story = view('eye', 'mobile');
/** @summary Check the cards switch to the model picture when "Ảnh mẫu" is chosen, on desktop. */
export const ModelViewDesktop: Story = view('face', 'desktop');
/** @summary Check the cards switch to the model picture when "Ảnh mẫu" is chosen, on a phone. */
export const ModelViewMobile: Story = view('face', 'mobile');

/** @summary "Ẩn bộ lọc" pressed: the column goes, the pill fills, and the grid runs four across. */
export const FiltersHiddenDesktop: Story = {
  ...at({}, 'desktop'),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: dict.filters.hide }));
    await expect(canvas.getByRole('button', { name: dict.filters.show })).toBeVisible();
    await expect(canvas.queryByRole('complementary')).not.toBeInTheDocument();
  },
};

const empty = { color: 'vivid', price: 'over-500k' };
const emptyPlay: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText(dict.collection.noResults)).toBeVisible();
  await expect(canvas.getByRole('link', { name: dict.filters.clearFilters })).toBeVisible();
};
/** @summary Filters that match no lens: the kit's Empty with "Xoá lọc", on desktop (not drawn; the spec's default). */
export const EmptyDesktop: Story = { ...at(empty, 'desktop'), play: emptyPlay };
/** @summary Filters that match no lens, on a phone. */
export const EmptyMobile: Story = { ...at(empty, 'mobile'), play: emptyPlay };
