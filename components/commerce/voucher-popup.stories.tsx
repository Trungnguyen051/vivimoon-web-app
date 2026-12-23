import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, screen, waitFor } from 'storybook/test';
import { cartVoucher, vouchers } from '@/content/mock/vouchers';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { VoucherPopup } from './voucher-popup';

const dict = getDictionary('vi');

/**
 * The mobile voucher pop-up behind "Xem tất cả" (`1135:9015`), open at 375. The cart keeps the
 * pick, so the story keeps it in state to show a pick taking effect. It is phone-only: no desktop story.
 */
const meta = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3, D4, D8); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  title: 'Commerce/VoucherPopup',
  component: VoucherPopup,
  args: { open: true, onOpenChange: fn(), currency: 'VND', locale: 'vi', dict, onPick: fn(), onSignIn: fn(), onClearError: fn() },
  render: function Render(args) {
    const [applied, setApplied] = useState(args.applied);
    return <VoucherPopup {...args} applied={applied} onPick={(code) => { args.onPick(code); setApplied(code); }} />;
  },
  globals: { viewport: { value: 'mobile' } },
} satisfies Meta<typeof VoucherPopup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Mock data: what the pricing mock lists at a 190.000₫ cart, usable first, the one still out of reach last. */
const MISSING = cartVoucher.minSpend! - 190_000;
const LISTED = [
  vouchers.find((v) => v.code === 'NEW30')!,
  vouchers.find((v) => v.code === 'FREESHIP')!,
  { ...cartVoucher, usable: false, missing: MISSING },
];

const shared: Story = {
  args: { vouchers: LISTED, applied: 'NEW30', error: undefined, guest: false },
  play: async ({ args, userEvent }) => {
    // The pop-up portals out of the story's canvas.
    const dialog = await waitFor(() => screen.getByRole('dialog'));
    await expect(screen.getByRole('heading', { name: dict.cart.voucher.title })).toBeVisible();
    await expect(screen.getByText(dict.cart.voucher.popupList)).toBeVisible();
    await expect(screen.getAllByRole('radio')).toHaveLength(3);
    await expect(screen.getByRole('radio', { name: LISTED[2].title })).toHaveAttribute('aria-disabled', 'true');
    await expect(screen.getByText(fill(dict.cart.voucher.lastMissing, { amount: '110.000₫' }))).toBeVisible();
    // "Điều kiện" hides this pop-up while its own is open, and closing it brings this one back with the focus on the link.
    const conditions = screen.getAllByRole('button', { name: dict.voucherTicket.conditions })[0];
    await userEvent.click(conditions);
    await waitFor(() => expect(screen.getByRole('dialog', { name: dict.voucherTicket.termsTitle })).toBeVisible());
    await expect(dialog).not.toBeVisible();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(conditions).toHaveFocus());
    await expect(dialog).toBeVisible();
    await userEvent.click(screen.getByRole('radio', { name: LISTED[1].title }));
    await expect(args.onPick).toHaveBeenCalledWith('FREESHIP');
    await expect(screen.getByRole('radio', { name: LISTED[1].title })).toBeChecked();
    await expect(dialog).toBeVisible();
  },
};

/** @summary Use it on a phone for a signed-out shopper: code box, sign-in banner, "Mã ưu đãi dành cho bạn" and every voucher, the last one greyed with "Mua thêm … để sử dụng mã cuối". Frame 1135:9015. */
export const GuestMobile: Story = {
  ...shared,
  args: { ...shared.args, guest: true },
  play: async (ctx) => {
    await shared.play!(ctx);
    await expect(screen.getByText(dict.signInBanner.title)).toBeVisible();
  },
};

/** @summary A signed-in shopper's pop-up: the same with no sign-in banner. No frame draws it. */
export const MemberMobile: Story = {
  ...shared,
  args: { ...shared.args, guest: false },
  play: async (ctx) => {
    await shared.play!(ctx);
    await expect(screen.queryByText(dict.signInBanner.title)).not.toBeInTheDocument();
  },
};
