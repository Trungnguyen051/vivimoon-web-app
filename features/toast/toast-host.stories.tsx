import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';
import { SiteShell } from '@/components/layout/site-shell';
import { useCartStore } from '@/features/cart/cart-store';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { type ToastTone } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { showToast } from './toast-store';
import { ToastHost } from './toast-host';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { mockSearch } from '@/lib/api/resources/search/mock';

/** The product menu as the shell hands it over: the catalog's product-menu read. */
const MENU = await mockCatalog.getProductMenu();
/** What the search panel opens with, as the shell hands it over: Search's opening-content read. */
const OPENING = await mockSearch.getOpeningContent('vi');

/**
 * @summary The site toasts over a page: where they sit, how they stack and enter; show one in code with `showToast`.
 *
 * The toast host over a page. Looks are the sign-in toast frames' (desktop success `1196:24921`
 * and failure `1221:26842`, mobile success `1418:26409` and failure `1418:26703`); the place is
 * not the frames': the stack starts 8px under the site header (owner's word, spec #425 round 2).
 * Each story raises its toasts and hovers one, which pauses the timers, so they hold for the shot.
 */
const dict = getDictionary('vi');

const meta = {
  title: 'Shell/ToastHost',
  component: ToastHost,
  args: { label: dict.common.notifications, closeLabel: dict.common.close },
  parameters: { nextjs: { appDirectory: true, navigation: { pathname: '/vi/about' } } },
  beforeEach: () => {
    useCartStore.setState({ lines: [] });
  },
  render: (args) => (
    <div className="-m-6">
      <ToastHost {...args} />
      <SiteShell locale="vi" dict={dict} menu={MENU} opening={OPENING} />
    </div>
  ),
} satisfies Meta<typeof ToastHost>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Mock toasts, with the text the frames write. */
const toasts = {
  success: { tone: 'success', message: 'Đăng nhập thành công' },
  error: { tone: 'error', message: 'Đăng nhập thất bại' },
  removedAddress: { tone: 'neutral', message: 'Đã xoá 1 địa chỉ trong danh sách' },
  usedAddress: { tone: 'success', message: 'Đã áp dụng địa chỉ của Nguyễn Văn A' },
} as const satisfies Record<string, { tone: ToastTone; message: string }>;

type Mock = (typeof toasts)[keyof typeof toasts];
type Play = Parameters<NonNullable<Story['play']>>[0];

/** The toasts' boxes on screen, top one first. */
const boxes = () => [...document.querySelectorAll('[data-slot="toast"]')].map((toast) => toast.getBoundingClientRect());

/** Waits for the top toast to sit 8px under the header's bottom edge, or under the screen's top with no header. */
const underHeader = () =>
  waitFor(() => {
    const header = document.querySelector('[data-site-header]')?.getBoundingClientRect().bottom ?? 0;
    expect(boxes()[0].top).toBeCloseTo(header + 8, 0);
  });

/** Raises the toasts, oldest first, hovers the stack so they stay, and waits for them to be in place. */
async function raise({ canvas, userEvent }: Play, list: Mock[]) {
  for (const [i, toast] of list.entries()) {
    showToast(toast.tone, toast.message);
    // An error is written twice (the box and the urgent announcement), so take the one in the stack.
    const [shown] = await canvas.findAllByText(toast.message, { selector: '[data-slot="toast-title"]' });
    if (i === 0) await userEvent.hover(shown);
  }
  await underHeader();
}

// Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
const contrastOff = { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } } as const;

/** Raised and held for the screenshot, so agents should not copy it: code calls `showToast`. */
const showing = (toast: Mock, viewport: 'desktop' | 'mobile'): Story => ({
  tags: ['!manifest'],
  parameters: contrastOff,
  globals: { viewport: { value: viewport } },
  play: async (context) => {
    await raise(context, [toast]);
    await expect(context.canvas.getByRole('button', { name: dict.common.close })).toBeVisible();
    // The frames' width and inset.
    await waitFor(() => {
      const [box] = boxes();
      expect(box.width).toBeCloseTo(viewport === 'desktop' ? 349 : 343, 0);
      expect(window.innerWidth - box.right).toBeCloseTo(viewport === 'desktop' ? 40 : 16, 0);
    });
  },
});

/** Four raised, three shown: the newest on top, 8px apart, and the fourth unseen below them, over none. */
const stacked = (viewport: 'desktop' | 'mobile'): Story => ({
  tags: ['!manifest'],
  parameters: contrastOff,
  globals: { viewport: { value: viewport } },
  play: async (context) => {
    await raise(context, [toasts.usedAddress, toasts.success, toasts.error, toasts.removedAddress]);
    await waitFor(() => {
      const [top, middle, bottom, unseen] = boxes();
      expect(middle.top).toBeCloseTo(top.bottom + 8, 0);
      expect(bottom.top).toBeCloseTo(middle.bottom + 8, 0);
      expect(unseen.top).toBeGreaterThanOrEqual(bottom.bottom);
    });
    const first = document.querySelector('[data-slot="toast"]')!;
    await expect(first).toHaveTextContent(toasts.removedAddress.message);
  },
});

/** A page long enough to scroll: the header sticks, the announcement bar leaves, and the toast follows. */
const scrolled = (viewport: 'desktop' | 'mobile'): Story => ({
  tags: ['!manifest'],
  parameters: contrastOff,
  globals: { viewport: { value: viewport } },
  render: (args) => (
    <div className="-m-6">
      <ToastHost {...args} />
      <SiteShell locale="vi" dict={dict} menu={MENU} opening={OPENING}>
        <div className="h-[200vh]" />
      </SiteShell>
    </div>
  ),
  play: async (context) => {
    await raise(context, [toasts.success]);
    const atTop = boxes()[0].top;
    window.scrollTo({ top: 400, behavior: 'instant' });
    await expect(document.querySelector('[data-site-header]')!.getBoundingClientRect().top).toBe(0);
    await underHeader();
    await expect(boxes()[0].top).toBeLessThan(atTop);
    window.scrollTo({ top: 0, behavior: 'instant' });
    await underHeader();
  },
});

/** Home draws no site header: the toast sits 8px from the screen's top. */
const noHeader = (viewport: 'desktop' | 'mobile'): Story => ({
  tags: ['!manifest'],
  globals: { viewport: { value: viewport } },
  render: (args) => <ToastHost {...args} />,
  play: async (context) => {
    await raise(context, [toasts.success]);
    await expect(boxes()[0].top).toBeCloseTo(8, 0);
  },
});

/** @summary Check this for a confirmation on desktop: green, 349px wide, 8px under the header at the right. Frame 1196:24921. */
export const SuccessDesktop = showing(toasts.success, 'desktop');
/** @summary Check this for a failure on desktop, announced urgently: red, in the same place as a confirmation. Frame 1221:26842. */
export const FailureDesktop = showing(toasts.error, 'desktop');
/** @summary Check this for a confirmation on a phone: full width less 16px a side, 8px under the header. Frame 1418:26409. */
export const SuccessMobile = showing(toasts.success, 'mobile');
/** @summary Check this for a failure on a phone, announced urgently: red, in the same place as a confirmation. Frame 1418:26703. */
export const FailureMobile = showing(toasts.error, 'mobile');
/** @summary Check this for the Address Book's delete toast on desktop: dark edge, as the Address Book frame draws it. Frame 1098:79034. */
export const RemovedAddressDesktop = showing(toasts.removedAddress, 'desktop');
/** @summary Check this for the toast after "Sử dụng" on a phone: green edge, close button. Frame 1136:11321. */
export const UsedAddressMobile = showing(toasts.usedAddress, 'mobile');
/** @summary Check this for more toasts than the three shown, on desktop: newest on top, 8px apart, the stack under the header. */
export const StackedDesktop = stacked('desktop');
/** @summary Check this for more toasts than the three shown, on a phone: newest on top, 8px apart, the stack under the header. */
export const StackedMobile = stacked('mobile');
/** @summary Check this for a toast on a scrolled desktop page: it follows the stuck header up. */
export const ScrolledDesktop = scrolled('desktop');
/** @summary Check this for a toast on a scrolled phone page: it follows the stuck header up. */
export const ScrolledMobile = scrolled('mobile');
/** @summary Check this for a toast on a desktop page with no site header (Home): 8px from the top. */
export const NoHeaderDesktop = noHeader('desktop');
/** @summary Check this for a toast on a phone page with no site header (Home): 8px from the top. */
export const NoHeaderMobile = noHeader('mobile');

/**
 * @summary Try the toasts by hand: each click calls `showToast`, as site code does, and the new one drops in on top of the others.
 *
 * Each leaves after 3 seconds; point at the stack to hold it, swipe one up or right to dismiss it. With reduced motion asked for,
 * toasts only fade (the global rule). Not a screenshot test (`!test`): a shot would catch the fade at a random point.
 */
export const FadeIn: Story = {
  tags: ['!test'],
  render: (args) => (
    <div className="-m-6">
      <ToastHost {...args} />
      <SiteShell locale="vi" dict={dict} menu={MENU} opening={OPENING}>
        <div className="p-10">
          <Button onClick={() => showToast(toasts.success.tone, toasts.success.message)}>Hiện thông báo</Button>
        </div>
      </SiteShell>
    </div>
  ),
};
