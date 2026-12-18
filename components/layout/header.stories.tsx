import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Header } from './header';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useCartStore } from '@/features/cart/cart-store';
import type { CartLine } from '@/lib/api/schemas/cart';

/**
 * Mirrors the header's frames (#331): 1094:5676 at 1440, 1157:42581 at 375, each with an
 * empty cart and with a count. The menu row's content is #334's and the logo's target #330's.
 */
const dict = getDictionary('vi');

const line: CartLine = {
  lineKey: 'story', productId: 'p-story', variantId: 'v-story', name: 'Sandkiss', sku: 'SK', unitPrice: 190_000,
  currency: 'VND', quantity: 1, purchaseUnit: 'pair', lensLine: 'moisture', replacement: 'monthly',
  rx: { sameBothEyes: true, left: { sph: -1 }, right: { sph: -1 } },
};

/** `-m-6` cancels the preview's padding, so the header spans the frame's width as it does on the page. */
function Frame({ width }: { width: number }) {
  return (
    <div data-screenshot-width={width} className="-m-6">
      <Header locale="vi" dict={dict} />
    </div>
  );
}

const meta = { title: 'Layout/Header', component: Header, args: { locale: 'vi', dict } } satisfies Meta<typeof Header>;

export default meta;
type Story = StoryObj<typeof meta>;

const emptyCart = () => { useCartStore.setState({ lines: [] }); };
const oneInCart = () => { useCartStore.setState({ lines: [line] }); };

export const Desktop: Story = { beforeEach: emptyCart, render: () => <Frame width={1440} /> };
export const DesktopWithCount: Story = { beforeEach: oneInCart, render: () => <Frame width={1440} /> };
export const Mobile: Story = { beforeEach: emptyCart, render: () => <Frame width={375} /> };
export const MobileWithCount: Story = { beforeEach: oneInCart, render: () => <Frame width={375} /> };
