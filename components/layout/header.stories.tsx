import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import { Header } from './header';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useCartStore } from '@/features/cart/cart-store';
import type { CartLine } from '@/lib/api/schemas/cart';
import type { ProductMenuGroup } from '@/lib/api/schemas/catalog';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';

/** The product menu as the shell hands it over: the catalog's product-menu read. */
const MENU = await mockCatalog.getProductMenu();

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
      <Header locale="vi" dict={dict} menu={MENU} />
    </div>
  );
}

/** The path sets the current section: Home marks nothing. */
const at = (pathname: string) => ({ nextjs: { appDirectory: true, navigation: { pathname } } });

const meta = {
  title: 'Layout/Header',
  component: Header,
  args: { locale: 'vi', dict, menu: MENU },
  parameters: at('/vi/home'),
} satisfies Meta<typeof Header>;

export default meta;
type Story = StoryObj<typeof meta>;

const emptyCart = () => { useCartStore.setState({ lines: [] }); };
const oneInCart = () => { useCartStore.setState({ lines: [line] }); };

/**
 * Use to check the desktop header with an empty cart, so the cart icon has no badge.
 *
 * @summary The desktop header with an empty cart.
 */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, beforeEach: emptyCart, render: () => <Frame /> };
/**
 * Use to check the cart badge on the desktop header once a line is in the cart.
 *
 * @summary The desktop header with one line in the cart.
 */
export const DesktopWithCount: Story = { globals: { viewport: { value: 'desktop' } }, beforeEach: oneInCart, render: () => <Frame /> };
/**
 * Use to check the mobile top bar (menu, search, centred logo, account, cart) with an empty cart.
 *
 * @summary The mobile header with an empty cart.
 */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } }, beforeEach: emptyCart, render: () => <Frame /> };
/**
 * Use to check the cart badge on the mobile top bar once a line is in the cart.
 *
 * @summary The mobile header with one line in the cart.
 */
export const MobileWithCount: Story = { globals: { viewport: { value: 'mobile' } }, beforeEach: oneInCart, render: () => <Frame /> };

/** The open panel hangs from the header with no line of the page between them (#440). */
async function expectPanelFlushUnderHeader() {
  const panel = document.querySelector('[data-slot="navigation-menu-popup"]');
  const header = document.querySelector('header');
  if (!panel || !header) throw new Error('The open panel or the header is missing');
  // The popup fades in over `base`; its edges are placed from the first frame, so no wait is needed.
  await expect(panel.getBoundingClientRect().top).toBeCloseTo(header.getBoundingClientRect().bottom, 2);
}

/** Sản phẩm open on a product list, showing one Lens Facet: hovers the item, then the Lens Facet. */
const productsOpenAt = (id: ProductMenuGroup['id']): Story => ({
  beforeEach: oneInCart,
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2); remove it once fixed.
  parameters: { ...at('/vi/collection/all-lenses'), a11y: { test: 'todo' } },
  globals: { viewport: { value: 'desktop' } },
  render: () => <Frame />,
  play: async () => {
    await userEvent.hover(await screen.findByRole('link', { name: dict.nav.products }));
    await userEvent.hover(await screen.findByRole('link', { name: dict.nav.facets[id] }));
    await screen.findByRole('list', { name: dict.nav.facets[id] });
    await expectPanelFlushUnderHeader();
  },
});

/**
 * Use to check the Sản phẩm menu opened on the Màu sắc Lens Facet, the section underlined.
 *
 * @summary The desktop Sản phẩm menu open on the Màu sắc facet.
 */
export const ProductsColor = productsOpenAt('color');
/**
 * Use to check the Sản phẩm menu opened on the Hạn sử dụng Lens Facet.
 *
 * @summary The desktop Sản phẩm menu open on the Hạn sử dụng facet.
 */
export const ProductsExpiry = productsOpenAt('expiry');
/**
 * Use to check the Sản phẩm menu opened on the Đường kính Lens Facet.
 *
 * @summary The desktop Sản phẩm menu open on the Đường kính facet.
 */
export const ProductsDiameter = productsOpenAt('diameter');
/**
 * Use to check the Sản phẩm menu opened on the Phụ kiện Lens Facet (kit variant 1095:10773); its
 * "Xem tất cả" opens Products Home, as under every other facet.
 *
 * @summary The desktop Sản phẩm menu open on the Phụ kiện facet.
 */
export const ProductsAccessories = productsOpenAt('accessories');
/**
 * Use to check the Tra cứu menu, opened by hovering its button on an order lookup page.
 *
 * @summary The desktop Tra cứu menu open on the order lookup page.
 */
export const Lookup: Story = {
  beforeEach: oneInCart,
  parameters: at('/vi/orders/track'),
  globals: { viewport: { value: 'desktop' } },
  render: () => <Frame />,
  play: async () => {
    await userEvent.hover(await screen.findByRole('button', { name: dict.nav.lookup }));
    await screen.findByRole('link', { name: dict.nav.loyaltyLookup });
    await expectPanelFlushUnderHeader();
  },
};

/** The icon opens the box, presses again to close it, and Escape and Tab close it too; the story leaves it open. */
const searchOpen = (viewport: 'desktop' | 'mobile'): Story => ({
  beforeEach: oneInCart,
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2); remove it once fixed.
  parameters: { a11y: { test: 'todo' } },
  globals: { viewport: { value: viewport } },
  render: () => <Frame />,
  play: async ({ canvas, userEvent }) => {
    const icon = canvas.getByRole('button', { name: dict.common.search });
    const field = () => screen.queryByRole('searchbox', { name: dict.common.search });
    const open = async () => {
      await userEvent.click(icon);
      await waitFor(() => expect(field()).toHaveFocus());
    };
    const closed = () => waitFor(() => expect(field()).not.toBeInTheDocument());

    await open();
    await userEvent.click(icon);
    await closed();

    await open();
    await userEvent.keyboard('{Escape}');
    await closed();
    await expect(icon).toHaveFocus();

    await open();
    const panel = screen.getByRole('dialog', { name: dict.common.search });
    for (let i = 0; i < 20 && panel.contains(document.activeElement); i++) await userEvent.tab();
    await closed();

    await open();
  },
});

/**
 * Use to check a change to the header or the search box on desktop, where the box covers the menu row and takes it out of reach.
 *
 * @summary Desktop search box open over the menu row, with its panel of popular searches.
 */
export const SearchOpenDesktop = searchOpen('desktop');
/**
 * Use to check a change to the header or the search box on a phone, where the box drops under the top bar over the page.
 *
 * @summary Phone search box open under the top bar.
 */
export const SearchOpenMobile = searchOpen('mobile');
