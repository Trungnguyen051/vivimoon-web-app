import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import HomePage from '@/app/[locale]/home/page';
import { TrackOrderView } from '@/app/[locale]/orders/track/track-view';
import { expect } from 'storybook/test';
import { SiteShell } from './site-shell';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useCartStore } from '@/features/cart/cart-store';
import type { CartLine } from '@/lib/api/schemas/cart';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { mockSearch } from '@/lib/api/resources/search/mock';

/** The product menu as the shell hands it over: the catalog's product-menu read. */
const MENU = await mockCatalog.getProductMenu();
/** What the search panel opens with, as the shell hands it over: Search's opening-content read. */
const OPENING = await mockSearch.getOpeningContent('vi');

/**
 * The finished Site Shell (#336), for the owner's by-eye check against Figma: the bar, header
 * and footer around an empty page, and Home with its two panels and the footer only. The pieces
 * is the locale layout's own `SiteShell`.
 * The pieces' own states are in Layout/AnnouncementBar, Layout/Header, Layout/Mobile menu and Shell/Footer.
 */
const dict = getDictionary('vi');

const line: CartLine = {
  lineKey: 'story', productId: 'p-story', variantId: 'v-story', name: 'Sandkiss', sku: 'SK', unitPrice: 190_000,
  currency: 'VND', quantity: 1, purchaseUnit: 'pair', lensLine: 'moisture', replacement: 'monthly',
  rx: { sameBothEyes: true, left: { sph: -1 }, right: { sph: -1 } },
};

/**
 * The shell around `children`, full bleed (`-m-6` undoes the preview's padding). On the page
 * Home's panels fill the window (`lg:h-svh`); a shot grows the frame to the page's height, which
 * they would chase, so here they take the desktop frame's 834px.
 */
function Shell({ children }: { children?: React.ReactNode }) {
  return (
    <div className="-m-6 lg:[&_[data-home-panel]]:h-[834px]">
      <SiteShell locale="vi" dict={dict} menu={MENU} opening={OPENING}>{children}</SiteShell>
    </div>
  );
}

/** The path sets the current section and whether the bar and header show (not on Home). */
const at = (pathname: string) => ({ nextjs: { appDirectory: true, navigation: { pathname } } });

const meta = {
  title: 'Shell/Site shell',
  // About is a page with no current section (spec story 16).
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { ...at('/vi/about'), a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  beforeEach: () => { useCartStore.setState({ lines: [] }); },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** A product list: Sản phẩm is current on desktop (the mobile menu draws no mark), one item in the cart. */
const inSection: Partial<Story> = {
  parameters: at('/vi/collection/all-lenses'),
  beforeEach: () => { useCartStore.setState({ lines: [line] }); },
};

/**
 * Use to check the bar, header and footer around an empty page at 1440, on a page with no current section.
 *
 * @summary The shell around an empty page at the desktop width.
 */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, render: () => <Shell /> };
/**
 * Use to check the bar, header and footer around an empty page at 375.
 *
 * @summary The shell around an empty page at the mobile width.
 */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } }, render: () => <Shell /> };
/**
 * Use to check the shell on a product list, where Sản phẩm is the current section and the cart holds one item.
 *
 * @summary The shell on a product list at the desktop width.
 */
export const DesktopInSection: Story = { globals: { viewport: { value: 'desktop' } }, ...inSection, render: () => <Shell /> };
/**
 * Use to check the shell on a product list at 375, where the mobile menu draws no current mark.
 *
 * @summary The shell on a product list at the mobile width.
 */
export const MobileInSection: Story = { globals: { viewport: { value: 'mobile' } }, ...inSection, render: () => <Shell /> };

/** Home is an async server page, so it is rendered before the story draws. */
const home: Partial<Story> = {
  parameters: at('/vi/home'),
  loaders: [async () => ({ page: await HomePage({ params: Promise.resolve({ locale: 'vi' }) }) })],
};

/**
 * Use to check Home with its two panels and the footer only (no bar or header), as the shell draws it at 1440.
 *
 * @summary The shell around Home at the desktop width.
 */
export const HomeDesktop: Story = { globals: { viewport: { value: 'desktop' } }, ...home, render: (_, { loaded }) => <Shell>{loaded.page}</Shell> };
/**
 * Use to check Home with its two panels and the footer only (no bar or header) at 375.
 *
 * @summary The shell around Home at the mobile width.
 */
export const HomeMobile: Story = { globals: { viewport: { value: 'mobile' } }, ...home, render: (_, { loaded }) => <Shell>{loaded.page}</Shell> };

/**
 * A page whose frames draw the footer straight under its content marks itself `data-footer-flush`, and the shell drops
 * its gap. The order tracking page does (`1075:1297`, `1138:11635`; its contrast is D1 and D3 too).
 */
const flushFooter: Partial<Story> = {
  parameters: at('/vi/orders/track'),
  render: () => (
    <Shell>
      <TrackOrderView order={undefined} lines={[]} typed="" locale="vi" dict={dict} />
    </Shell>
  ),
  play: async ({ canvasElement }) => {
    const main = canvasElement.querySelector('main')!;
    const footer = canvasElement.querySelector('footer')!;
    await expect(footer.getBoundingClientRect().top).toBe(main.getBoundingClientRect().bottom);
  },
};

/**
 * Use to check the footer straight under the order tracking page at 1440, unlike the gap other pages keep.
 *
 * @summary The shell around a flush-footer page at the desktop width.
 */
export const FlushFooterDesktop: Story = { globals: { viewport: { value: 'desktop' } }, ...flushFooter };
/**
 * Use to check the footer straight under the order tracking page at 375.
 *
 * @summary The shell around a flush-footer page at the mobile width.
 */
export const FlushFooterMobile: Story = { globals: { viewport: { value: 'mobile' } }, ...flushFooter };
