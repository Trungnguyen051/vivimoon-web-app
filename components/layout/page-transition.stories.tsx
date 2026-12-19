import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import StoresPage from '@/app/[locale]/stores/page';

/**
 * A real page inside `PageTransition`, on the installed React (#338). The fade itself needs a
 * navigation in a real browser; this shows the wrapper renders its page unchanged.
 */
const meta = {
  title: 'Shell/Page transition',
  parameters: { layout: 'fullscreen' },
  loaders: [async () => ({ page: await StoresPage({ params: Promise.resolve({ locale: 'vi' }), searchParams: Promise.resolve({}) }) })],
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Use to check that the wrapper renders a real page unchanged; the fade needs a real navigation.
 *
 * @summary A real page rendered inside `PageTransition`.
 */
export const PageInsideTheWrapper: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: (_, { loaded }) => <div>{loaded.page}</div>,
};
