import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { SiteShell } from '@/components/layout/site-shell';
import { useCartStore } from '@/features/cart/cart-store';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { toastRole, type ToastTone } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { showToast, useToastStore } from './toast-store';
import { ToastHost } from './toast-host';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';

/** The product menu as the shell hands it over: the catalog's product-menu read. */
const MENU = await mockCatalog.getProductMenu();

/**
 * @summary The site toast over a page, where it sits and how it enters; show one in code with `showToast`.
 *
 * The toast host over a page, as the sign-in toast frames draw it: desktop success `1196:24921`
 * and failure `1221:26842`, mobile success `1418:26409` and failure `1418:26703`. The toast is
 * put straight into the store, so it holds still for the shot; `showToast` would start the
 * 3 second timer. The page behind is the shell around an empty page (the frames draw a product
 * page); only the toast and where it sits are being checked.
 */
const dict = getDictionary('vi');

const meta = {
  title: 'Shell/ToastHost',
  component: ToastHost,
  args: { closeLabel: dict.common.close },
  parameters: { nextjs: { appDirectory: true, navigation: { pathname: '/vi/about' } } },
  render: (args) => (
    <div className="-m-6">
      <SiteShell locale="vi" dict={dict} menu={MENU} />
      <ToastHost {...args} />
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

/** Held still in the store for the screenshot, so agents should not copy it: code calls `showToast`. */
const showing = (toast: (typeof toasts)[keyof typeof toasts], viewport: 'desktop' | 'mobile'): Story => ({
  tags: ['!manifest'],
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { test: 'todo' } },
  globals: { viewport: { value: viewport } },
  beforeEach: () => {
    useCartStore.setState({ lines: [] });
    useToastStore.setState({ toast: { id: 1, tone: toast.tone, message: toast.message }, open: true });
  },
  play: async ({ canvas }) => {
    const region = canvas.getAllByRole(toastRole[toast.tone]).find((el) => el.textContent === toast.message);
    await expect(region).toBeVisible();
    await expect(canvas.getByRole('button', { name: dict.common.close })).toBeVisible();
  },
});

/** @summary Check this for a confirmation on desktop: green, 349px wide, 120px down at the right. Frame 1196:24921. */
export const SuccessDesktop = showing(toasts.success, 'desktop');
/** @summary Check this for a failure on desktop, read out as an alert: red, in the same place as a confirmation. Frame 1221:26842. */
export const FailureDesktop = showing(toasts.error, 'desktop');
/** @summary Check this for a confirmation on a phone: full width less 16px a side, under the header. Frame 1418:26409. */
export const SuccessMobile = showing(toasts.success, 'mobile');
/** @summary Check this for a failure on a phone, read out as an alert: red, in the same place as a confirmation. Frame 1418:26703. */
export const FailureMobile = showing(toasts.error, 'mobile');

/** @summary Check this for the Address Book's delete toast on desktop: dark edge, as the Address Book frame draws it. Frame 1098:79034. */
export const RemovedAddressDesktop = showing(toasts.removedAddress, 'desktop');
/** @summary Check this for the toast after "Sử dụng" on a phone: green edge, close button. Frame 1136:11321. */
export const UsedAddressMobile = showing(toasts.usedAddress, 'mobile');

/**
 * @summary Watch the toast enter: each click calls `showToast`, as site code does, and the toast drops 12px and fades in over base.
 *
 * Click again once it has left (3 seconds) to replay the fade; a click while it shows only swaps
 * the text in place, as on the site. With reduced motion asked for, it fades over fast without
 * the drop (the global rule). Not a screenshot test (`!test`): a shot would catch the fade at a
 * random point.
 */
export const FadeIn: Story = {
  tags: ['!test'],
  beforeEach: () => {
    useCartStore.setState({ lines: [] });
    useToastStore.setState({ toast: null, open: false });
  },
  render: (args) => (
    <div className="-m-6">
      <SiteShell locale="vi" dict={dict} menu={MENU}>
        <div className="p-10">
          <Button onClick={() => showToast(toasts.success.tone, toasts.success.message)}>Hiện thông báo</Button>
        </div>
      </SiteShell>
      <ToastHost {...args} />
    </div>
  ),
};
