import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { Package } from '@untitledui/icons';
import { Button } from '@/components/ui/button';
import { AccountEmptyState, AccountStickyBar, AccountTitle } from './account-frame';

/**
 * The two pieces the account frame gives its pages: the title (a bar on a phone, the H1 on desktop) and the phone's bar of
 * buttons stuck to the bottom. Frames `1352:25188` (title), `1352:25374`, `1424:103643`, `1357:27165` (bars).
 */
const meta = {
  title: 'Account/AccountFrame',
  component: AccountTitle,
  /** `-m-6` undoes the preview's padding; `p-4 lg:p-10` is the frame's own, which the title bar bleeds out of on a phone. */
  decorators: [(Story) => <div className="-m-6 p-4 lg:p-10"><Story /></div>],
  parameters: { nextjs: { appDirectory: true, navigation: { pathname: '/vi/account/profile' } } },
} satisfies Meta<typeof AccountTitle>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check an account page's title on a phone: a full-width bar with the page's name and a line under it, no back arrow. */
export const TitleBarMobile: Story = {
  args: { children: 'Thông tin tài khoản' },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'Thông tin tài khoản' })).toBeVisible();
  },
};

/** @summary Use to check the same title from the desktop breakpoint, where it is the page's H1 in the large title type. */
export const TitleDesktop: Story = {
  args: { children: 'Thông tin tài khoản' },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'Thông tin tài khoản' })).toBeVisible();
  },
};

const barStory = (buttons: React.ReactNode): Story => ({
  args: { children: 'Thông tin tài khoản' },
  globals: { viewport: { value: 'mobile' } },
  render: (args) => (
    <div className="flex min-h-[640px] flex-col gap-4">
      <AccountTitle {...args} />
      <p className="text-body-14 text-neutral-2">Page content ends here; the bar keeps its own room under it.</p>
      <AccountStickyBar>{buttons}</AccountStickyBar>
    </div>
  ),
});

/** @summary Use when a phone page has one action, such as "Thêm địa chỉ mới" on the address page: one full-width button. */
export const StickyBarOneButton: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...barStory(<Button size="lg" className="flex-1">Thêm địa chỉ mới</Button>),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button')).toHaveLength(1);
  },
};

/** @summary Use when a phone page has a cancel and a main action, such as "Huỷ" and "Lưu chỉnh sửa" on the edit screen: a small red outline button beside a wide gold one. */
export const StickyBarTwoButtons: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...barStory(
    <>
      <Button size="lg" variant="outline" tone="red">Huỷ</Button>
      <Button size="lg" className="flex-1">Lưu chỉnh sửa</Button>
    </>,
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button')).toHaveLength(2);
  },
};

const empty = (
  <AccountEmptyState
    icon={<Package />} title="Bạn chưa có đơn hàng nào" text="Khám phá các mẫu lens Hàn Quốc chính hãng và đặt đơn đầu tiên của bạn."
    action={<Button size="lg" className="max-lg:h-12">Mua sắm ngay</Button>}
  />
);

/** @summary Use for a page or tab with nothing in it, at 1440: the 96px icon circle, the title, the line and the button, as the order history draws it (1295:28268). */
export const EmptyStateDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: { children: '' },
  globals: { viewport: { value: 'desktop' } },
  render: () => empty,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: 'Bạn chưa có đơn hàng nào' })).toBeVisible();
  },
};

/** @summary Use for the same empty state on a phone: the 64px circle, the smaller type and a 48px button (1355:25304). */
export const EmptyStateMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: { children: '' },
  globals: { viewport: { value: 'mobile' } },
  render: () => empty,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: 'Bạn chưa có đơn hàng nào' })).toBeVisible();
  },
};
