import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { screen, userEvent } from 'storybook/test';
import { Header } from './header';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useCartStore } from '@/features/cart/cart-store';
import type { CartLine } from '@/lib/api/schemas/cart';
import type { FacetId } from '@/lib/products/lens-facets';

/**
 * Mirrors the header's frames (#331): 1094:5676 at 1440, 1157:42581 at 375, each with an
 * empty cart and with a count. The menu row's content is #334's and the logo's target #330's.
 *
 * The open menus mirror the kit's Navigation states (UI kit 504:1619, 504:1737, 504:1814,
 * 1095:10773 for the four groups, 1408:94451 for Tra cứu) and the three "Hover vào
 * navigation" frames (1095:15563, 1095:16101, 1095:16576): opened by hovering, as a shopper does,
 * on a page of the section each frame underlines.
 */
const dict = getDictionary('vi');

const line: CartLine = {
  lineKey: 'story', productId: 'p-story', variantId: 'v-story', name: 'Sandkiss', sku: 'SK', unitPrice: 190_000,
  currency: 'VND', quantity: 1, purchaseUnit: 'pair', lensLine: 'moisture', replacement: 'monthly',
  rx: { sameBothEyes: true, left: { sph: -1 }, right: { sph: -1 } },
};

/** `-m-6` cancels the preview's padding, so the header spans the frame's width as it does on the page. */
function Frame() {
  return (
    <div className="-m-6">
      <Header locale="vi" dict={dict} />
    </div>
  );
}

/** The path sets the current section: Home marks nothing. */
const at = (pathname: string) => ({ nextjs: { appDirectory: true, navigation: { pathname } } });

const meta = {
  title: 'Layout/Header',
  component: Header,
  args: { locale: 'vi', dict },
  parameters: at('/vi/home'),
} satisfies Meta<typeof Header>;

export default meta;
type Story = StoryObj<typeof meta>;

const emptyCart = () => { useCartStore.setState({ lines: [] }); };
const oneInCart = () => { useCartStore.setState({ lines: [line] }); };

export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, beforeEach: emptyCart, render: () => <Frame /> };
export const DesktopWithCount: Story = { globals: { viewport: { value: 'desktop' } }, beforeEach: oneInCart, render: () => <Frame /> };
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } }, beforeEach: emptyCart, render: () => <Frame /> };
export const MobileWithCount: Story = { globals: { viewport: { value: 'mobile' } }, beforeEach: oneInCart, render: () => <Frame /> };

/** Sản phẩm open on a product list, showing one Lens Facet: hovers the item, then the Lens Facet. */
const productsOpenAt = (id: FacetId): Story => ({
  beforeEach: oneInCart,
  parameters: at('/vi/collection/all-lenses'),
  globals: { viewport: { value: 'desktop' } },
  render: () => <Frame />,
  play: async () => {
    await userEvent.hover(await screen.findByRole('link', { name: dict.nav.products }));
    await userEvent.hover(await screen.findByRole('link', { name: dict.nav.facets[id] }));
    await screen.findByRole('list', { name: dict.nav.facets[id] });
  },
});

export const ProductsColor = productsOpenAt('color');
export const ProductsExpiry = productsOpenAt('expiry');
export const ProductsDiameter = productsOpenAt('diameter');
export const ProductsAccessories = productsOpenAt('accessories');
export const Lookup: Story = {
  beforeEach: oneInCart,
  parameters: at('/vi/orders/track'),
  globals: { viewport: { value: 'desktop' } },
  render: () => <Frame />,
  play: async () => {
    await userEvent.hover(await screen.findByRole('button', { name: dict.nav.lookup }));
    await screen.findByRole('link', { name: dict.nav.loyaltyLookup });
  },
};
