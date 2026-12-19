import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import ProductsHomePage from '@/app/[locale]/products/page';
import { getDictionary } from '@/lib/i18n/dictionaries';

const dict = getDictionary('vi');

/**
 * Products Home as the server renders it from the mock read: hero, Lens cho từng khoảnh khắc,
 * Lens cho mọi make-up look, Sản phẩm mới, the quiz, Bạn đang tìm lens..., VIVIMOON TV and the
 * returns banner. Desktop `1094:5673`, mobile `1122:169`. The quiz keeps its earlier block until
 * the quiz ticket replaces it.
 */
const meta = {
  title: 'Products/ProductsHomePage',
  parameters: { layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/products' } } },
  loaders: [async () => ({ page: await ProductsHomePage({ params: Promise.resolve({ locale: 'vi' }) }) })],
  render: (_, { loaded }) => <div>{loaded.page}</div>,
  play: async ({ canvas }) => {
    const headings = canvas.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    const order = [dict.home.moments.title, dict.home.makeup.title, dict.home.quiz.title, dict.home.shopByFilter.title, dict.home.tv.title];
    await expect(headings.filter((h) => order.includes(h ?? ''))).toEqual(order);
  },
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

/** @summary The whole page at 1440, every section in the drawn order, for the eye against `1094:5673`. */
export const DefaultDesktop: Story = { globals: { viewport: { value: 'desktop' } } };
/** @summary The whole page on a phone, against `1122:169`. */
export const DefaultMobile: Story = { globals: { viewport: { value: 'mobile' } } };
