import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { AnnouncementBar } from './announcement-bar';
import { Header } from './header';
import { MobileNav } from './mobile-nav';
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
 * The mobile menu's drawn open states (#335), inside "Menu/ Sản phẩm" (1157:44113): the menu
 * open (1157:43408), then Sản phẩm with each group open (Màu sắc 1121:66, Hạn sử dụng 1157:43547,
 * Đường kính 1157:43827, Phụ kiện 1157:43971). The closed top bar is Layout/Header's Mobile story.
 * Each frame carries one item in the cart and is 812px tall.
 */
const dict = getDictionary('vi');

const line: CartLine = {
  lineKey: 'story', productId: 'p-story', variantId: 'v-story', name: 'Sandkiss', sku: 'SK', unitPrice: 190_000,
  currency: 'VND', quantity: 1, purchaseUnit: 'pair', lensLine: 'moisture', replacement: 'monthly',
  rx: { sameBothEyes: true, left: { sph: -1 }, right: { sph: -1 } },
};

/** `-m-6` cancels the preview's padding, so the bar and header span the frame as they do on the page. */
function Frame() {
  return (
    <div className="-m-6 min-h-[812px] bg-white">
      <AnnouncementBar claims={dict.announcement} />
      <Header locale="vi" dict={dict} menu={MENU} opening={OPENING} />
    </div>
  );
}

/** Lets the sheet's fade and the accordion's height transition finish, so the shot is not mid-motion. */
const settle = () => Promise.all(document.getAnimations().map((animation) => animation.finished));

const meta = {
  title: 'Layout/Mobile menu',
  component: MobileNav,
  args: { locale: 'vi', dict, menu: MENU },
  // The play opens the menu, which only shows below `lg`, so the frame is 375 wide from the start.
  globals: { viewport: { value: 'mobile' } },
  // The header's account icon reads the app router (spec #343).
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, nextjs: { appDirectory: true } },
  beforeEach: () => { useCartStore.setState({ lines: [line] }); },
  render: () => <Frame />,
} satisfies Meta<typeof MobileNav>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Opens the menu, then Sản phẩm and the given group when one is named. */
const openTo = (facet?: ProductMenuGroup['id']): Story['play'] => async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole('button', { name: dict.common.menu }));
  // The sheet moves focus to its first row a moment after it opens; blurring before that lands
  // leaves the ring on "Về Vivimoon" in the shot (the flaky Open baseline).
  await waitFor(() => expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true));
  if (facet) {
    await userEvent.click(await screen.findByRole('button', { name: dict.nav.products }));
    await userEvent.click(screen.getByRole('button', { name: dict.nav.facets[facet] }));
    // 1121:66: a 56px row, and 44px for each group inside it.
    await expect(screen.getByRole('button', { name: dict.nav.products }).offsetHeight).toBe(56);
    await expect(screen.getByRole('button', { name: dict.nav.facets[facet] }).offsetHeight).toBe(44);
  }
  await settle();
  // Opening and clicking leave a focus ring on a row, which the frames do not draw.
  (document.activeElement as HTMLElement | null)?.blur();
};

/**
 * Use to check the menu open with the five items, before any group is expanded.
 *
 * @summary The mobile menu open.
 */
export const Open: Story = { play: openTo() };
/**
 * Use to check Sản phẩm expanded with the Màu sắc group open.
 *
 * @summary The mobile menu with the Màu sắc group open.
 */
export const ColourOpen: Story = { play: openTo('color') };
/**
 * Use to check Sản phẩm expanded with the Hạn sử dụng group open.
 *
 * @summary The mobile menu with the Hạn sử dụng group open.
 */
export const ExpiryOpen: Story = { play: openTo('expiry') };
/**
 * Use to check Sản phẩm expanded with the Đường kính group open.
 *
 * @summary The mobile menu with the Đường kính group open.
 */
export const DiameterOpen: Story = { play: openTo('diameter') };
/**
 * Use to check Sản phẩm expanded with the Phụ kiện group open.
 *
 * @summary The mobile menu with the Phụ kiện group open.
 */
export const AccessoriesOpen: Story = { play: openTo('accessories') };
