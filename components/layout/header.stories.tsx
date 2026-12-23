import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent } from 'storybook/test';
import { Header } from './header';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useCartStore } from '@/features/cart/cart-store';
import type { CartLine } from '@/lib/api/schemas/cart';
import type { ProductMenuGroup } from '@/lib/api/schemas/catalog';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { mockSearch } from '@/lib/api/resources/search/mock';

/** The product menu as the shell hands it over: the catalog's product-menu read. */
const MENU = await mockCatalog.getProductMenu();
/** What the search panel opens with, as the shell hands it over: Search's opening-content read. */
const OPENING = await mockSearch.getOpeningContent('vi');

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
      <Header locale="vi" dict={dict} menu={MENU} opening={OPENING} />
    </div>
  );
}

/** The path sets the current section: Home marks nothing. */
const at = (pathname: string) => ({ nextjs: { appDirectory: true, navigation: { pathname } } });

const meta = {
  title: 'Layout/Header',
  component: Header,
  args: { locale: 'vi', dict, menu: MENU, opening: OPENING },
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
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  beforeEach: emptyCart,
  render: () => <Frame />,
  play: async ({ canvas }) => {
    // 1157:42581: a 56px row and its 1px line, the glyphs 16px down.
    const header = canvas.getByRole('banner').getBoundingClientRect();
    await expect(header.height).toBe(57);
    await expect(canvas.getByRole('link', { name: dict.cart.title }).querySelector('svg')!.getBoundingClientRect().top - header.top).toBe(16);
  },
};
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
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2); remove it once fixed.
  parameters: { ...at('/vi/collection/all-lenses'), a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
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
    const item = await screen.findByRole('button', { name: dict.nav.lookup });
    await userEvent.hover(item);
    await screen.findByRole('link', { name: dict.nav.loyaltyLookup });
    await expectPanelFlushUnderHeader();
    // 1408:94451: the panel starts 74px left of its item.
    const panel = document.querySelector('[data-slot="navigation-menu-popup"]')!.getBoundingClientRect();
    await expect(item.getBoundingClientRect().left - panel.left).toBeCloseTo(74, 0);
  },
};
