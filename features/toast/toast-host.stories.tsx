import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { SiteShell } from '@/components/layout/site-shell';
import { useCartStore } from '@/features/cart/cart-store';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { ToastTone } from '@/components/ui/toast';
import { useToastStore } from './toast-store';
import { ToastHost } from './toast-host';

/**
 * The toast host over a page, as the sign-in toast frames draw it: desktop success `1196:24921`
 * and failure `1221:26842`, mobile success `1418:26409` and failure `1418:26703`. The toast is
 * put straight into the store, so it holds still for the shot; `showToast` would start the
 * 3 second timer. The page behind is the shell around an empty page (the frames draw a product
 * page); only the toast and where it sits are being checked.
 */
const dict = getDictionary('vi');

const meta = {
  component: ToastHost,
  args: { closeLabel: dict.common.close },
  parameters: { nextjs: { appDirectory: true, navigation: { pathname: '/vi/about' } } },
  render: (args) => (
    <div className="-m-6">
      <SiteShell locale="vi" dict={dict} />
      <ToastHost {...args} />
    </div>
  ),
} satisfies Meta<typeof ToastHost>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Mock toasts, with the text the frames write. */
const toasts = {
  success: { tone: 'success', message: 'Đăng nhập thành công', role: 'status' },
  error: { tone: 'error', message: 'Đăng nhập thất bại', role: 'alert' },
} as const satisfies Record<string, { tone: ToastTone; message: string; role: 'status' | 'alert' }>;

const showing = (toast: (typeof toasts)[keyof typeof toasts], viewport: 'desktop' | 'mobile'): Story => ({
  globals: { viewport: { value: viewport } },
  beforeEach: () => {
    useCartStore.setState({ lines: [] });
    useToastStore.setState({ toast: { id: 1, tone: toast.tone, message: toast.message }, open: true });
  },
  play: async ({ canvas }) => {
    const region = canvas.getAllByRole(toast.role).find((el) => el.textContent === toast.message);
    await expect(region).toBeVisible();
    await expect(canvas.getByRole('button', { name: dict.common.close })).toBeVisible();
  },
});

export const SuccessDesktop = showing(toasts.success, 'desktop');
export const FailureDesktop = showing(toasts.error, 'desktop');
export const SuccessMobile = showing(toasts.success, 'mobile');
export const FailureMobile = showing(toasts.error, 'mobile');
