import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import HomePage from '@/app/[locale]/home/page';
import { SiteShell } from './site-shell';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useCartStore } from '@/features/cart/cart-store';
import type { CartLine } from '@/lib/api/schemas/cart';

/**
 * The finished Site Shell (#336), for the owner's by-eye check against Figma: the bar, header
 * and footer around an empty page, and Home with its two panels and the footer only. The pieces
 * is the locale layout's own `SiteShell`. The layout's pop-ups (its `overlays`: welcome dialog,
 * comparison tray, mini cart) are left out: none shows on a first, empty visit to a page, and no
 * shell frame draws them.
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
      <SiteShell locale="vi" dict={dict}>{children}</SiteShell>
    </div>
  );
}

/** The path sets the current section and whether the bar and header show (not on Home). */
const at = (pathname: string) => ({ nextjs: { appDirectory: true, navigation: { pathname } } });

const meta = {
  title: 'Shell/Site shell',
  // About is a page with no current section (spec story 16).
  parameters: at('/vi/about'),
  beforeEach: () => { useCartStore.setState({ lines: [] }); },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** A product list: Sản phẩm is current on desktop (the mobile menu draws no mark), one item in the cart. */
const inSection: Partial<Story> = {
  parameters: at('/vi/collection/all-lenses'),
  beforeEach: () => { useCartStore.setState({ lines: [line] }); },
};

export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, render: () => <Shell /> };
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } }, render: () => <Shell /> };
export const DesktopInSection: Story = { globals: { viewport: { value: 'desktop' } }, ...inSection, render: () => <Shell /> };
export const MobileInSection: Story = { globals: { viewport: { value: 'mobile' } }, ...inSection, render: () => <Shell /> };

/** Home is an async server page, so it is rendered before the story draws. */
const home: Partial<Story> = {
  parameters: at('/vi/home'),
  loaders: [async () => ({ page: await HomePage({ params: Promise.resolve({ locale: 'vi' }) }) })],
};

export const HomeDesktop: Story = { globals: { viewport: { value: 'desktop' } }, ...home, render: (_, { loaded }) => <Shell>{loaded.page}</Shell> };
export const HomeMobile: Story = { globals: { viewport: { value: 'mobile' } }, ...home, render: (_, { loaded }) => <Shell>{loaded.page}</Shell> };
