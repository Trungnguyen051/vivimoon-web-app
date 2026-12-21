import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { Button } from '@/components/ui/button';
import { AccountStickyBar, AccountTitle } from './account-frame';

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
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { test: 'todo' } },
  ...barStory(<Button size="lg" className="h-12 flex-1 text-body-16">Thêm địa chỉ mới</Button>),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button')).toHaveLength(1);
  },
};

/** @summary Use when a phone page has a cancel and a main action, such as "Huỷ" and "Lưu chỉnh sửa" on the edit screen: a small red outline button beside a wide gold one. */
export const StickyBarTwoButtons: Story = {
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { test: 'todo' } },
  ...barStory(
    <>
      <Button size="lg" variant="outline" tone="red">Huỷ</Button>
      <Button size="lg" className="h-12 flex-1 text-body-16">Lưu chỉnh sửa</Button>
    </>,
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button')).toHaveLength(2);
  },
};
