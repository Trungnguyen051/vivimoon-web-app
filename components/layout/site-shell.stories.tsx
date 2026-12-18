import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import HomePage from '@/app/[locale]/home/page';
import { AnnouncementBar } from './announcement-bar';
import { Header } from './header';
import { Footer } from './footer';
import { SiteChrome } from './site-chrome';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useCartStore } from '@/features/cart/cart-store';
import type { CartLine } from '@/lib/api/schemas/cart';

/**
 * The finished Site Shell (#336), for the owner's by-eye check against Figma: the bar, header
 * and footer around an empty page, and Home with its two panels and the footer only. The pieces
 * are the ones the locale layout mounts, in its order, with Home's leaving-off decided by the
 * same `SiteChrome`. The layout's pop-ups (welcome dialog, comparison tray, mini cart) are left
 * out: none shows on a first, empty visit to a page, and no shell frame draws them.
 * The pieces' own states are in Layout/AnnouncementBar, Layout/Header, Layout/Mobile menu and Shell/Footer.
 */
const dict = getDictionary('vi');

const line: CartLine = {
  lineKey: 'story', productId: 'p-story', variantId: 'v-story', name: 'Sandkiss', sku: 'SK', unitPrice: 190_000,
  currency: 'VND', quantity: 1, purchaseUnit: 'pair', lensLine: 'moisture', replacement: 'monthly',
  rx: { sameBothEyes: true, left: { sph: -1 }, right: { sph: -1 } },
};

/**
 * The locale layout's shell around `children`, full bleed (`-m-6` undoes the preview's padding).
 * On the page Home's panels fill the window (`lg:h-svh`); a shot grows the frame to the page's
 * height, which they would chase, so here they take the desktop frame's 834px.
 */
function Shell({ width, children }: { width: number; children?: React.ReactNode }) {
  return (
    <div data-screenshot-width={width} className="-m-6 lg:[&_main>div>div]:h-[834px]">
      <SiteChrome>
        <AnnouncementBar claims={dict.announcement} />
        <Header locale="vi" dict={dict} />
      </SiteChrome>
      <main>{children}</main>
      <SiteChrome>
        <div aria-hidden data-footer-gap className="mt-24" />
      </SiteChrome>
      <Footer locale="vi" dict={dict} />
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

export const Desktop: Story = { render: () => <Shell width={1440} /> };
export const Mobile: Story = { render: () => <Shell width={375} /> };
export const DesktopInSection: Story = { ...inSection, render: () => <Shell width={1440} /> };
export const MobileInSection: Story = { ...inSection, render: () => <Shell width={375} /> };

/** Home is an async server page, so it is rendered before the story draws. */
const home: Partial<Story> = {
  parameters: at('/vi/home'),
  loaders: [async () => ({ page: await HomePage({ params: Promise.resolve({ locale: 'vi' }) }) })],
};

export const HomeDesktop: Story = { ...home, render: (_, { loaded }) => <Shell width={1440}>{loaded.page}</Shell> };
export const HomeMobile: Story = { ...home, render: (_, { loaded }) => <Shell width={375}>{loaded.page}</Shell> };
