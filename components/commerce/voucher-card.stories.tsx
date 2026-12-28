import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { cartVoucher, vouchers } from '@/content/mock/vouchers';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { VoucherCard } from './voucher-card';

const dict = getDictionary('vi');

/**
 * The cart's "Mã giảm giá" card: desktop `1097:60296`, member `1098:73131`, mobile `1131:8449`,
 * member `1136:10259`. The tickets are one radio group; the cart keeps the pick, so the story
 * keeps it in state to show a pick taking effect.
 */
const meta = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D3, D4, D8); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  title: 'Commerce/VoucherCard',
  component: VoucherCard,
  args: { currency: 'VND', locale: 'vi', dict, onPick: fn(), onSignIn: fn(), onClearError: fn() },
  render: function Render(args) {
    const [applied, setApplied] = useState(args.applied);
    return <VoucherCard {...args} applied={applied} onPick={(code) => { args.onPick(code); setApplied(code); }} />;
  },
  decorators: [(Story) => <div className="w-[343px] max-w-[calc(100vw-2rem)] lg:w-[502px]"><Story /></div>],
} satisfies Meta<typeof VoucherCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Mock data: what the pricing mock lists to a guest at a 190.000₫ cart, and what is left of the free-shipping threshold. */
const SHOWN = [
  vouchers.find((v) => v.code === 'NEW30')!,
  vouchers.find((v) => v.code === 'FREESHIP')!,
  { ...cartVoucher, usable: false, missing: cartVoucher.minSpend! - 190_000 },
];
const MOCK = { vouchers: SHOWN, freeShipping: { threshold: 300_000, missing: 110_000 }, applied: 'NEW30' };

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

const guest: Story = {
  args: { ...MOCK, guest: true, error: undefined },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('heading', { name: dict.cart.voucher.title })).toBeVisible();
    await expect(canvas.getByText(dict.signInBanner.title)).toBeVisible();
    // A voucher below its minimum spend is in the row too, greyed: its radio is off.
    await expect(canvas.getAllByRole('radio')).toHaveLength(3);
    await expect(canvas.getByRole('radio', { name: SHOWN[2].title })).toHaveAttribute('aria-disabled', 'true');
    await expect(canvas.getByRole('radio', { name: SHOWN[0].title })).toBeChecked();
    await userEvent.click(canvas.getByRole('radio', { name: SHOWN[1].title }));
    await expect(args.onPick).toHaveBeenCalledWith('FREESHIP');
    await expect(canvas.getByRole('radio', { name: SHOWN[1].title })).toBeChecked();
    await expect(canvas.getByRole('button', { name: dict.cart.voucher.apply })).toBeDisabled();
  },
};

const member: Story = {
  args: { ...MOCK, guest: false, error: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(dict.signInBanner.title)).not.toBeInTheDocument();
    await expect(canvas.getByText(fill(dict.freeship.remaining, { amount: '110.000₫' }))).toBeVisible();
  },
};

const loading: Story = {
  args: { vouchers: [], loading: true, freeShipping: undefined, applied: undefined, guest: false, error: undefined },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByRole('radiogroup')).not.toBeInTheDocument();
    await expect(canvasElement.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(3);
  },
};

const refused: Story = {
  args: { ...MOCK, guest: false, applied: undefined, error: { code: 'EXPIRED50', reason: 'expired' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(fill(dict.cart.voucher.errors.expired, { code: 'EXPIRED50' }));
  },
};

/** @summary Use it for a signed-out shopper: Freeship bar, sign-in banner, code box and the row of tickets (the one below its minimum greyed), the best one picked. Frame 1097:60296. */
export const GuestDesktop: Story = { ...at('desktop'), ...guest };
/** @summary The guest's card on a phone, with "Xem tất cả" at the title's right and the tickets scrolling sideways. Frame 1131:8449. */
export const GuestMobile: Story = { ...at('mobile'), ...guest };
/** @summary A signed-in shopper's card: the same, with no sign-in banner. Frame 1098:73131. */
export const MemberDesktop: Story = { ...at('desktop'), ...member };
/** @summary The member's card on a phone. Frame 1136:10259. */
export const MemberMobile: Story = { ...at('mobile'), ...member };
/** @summary Use it until the first price answer: grey tickets keep the row's room, so the cart does not move when the vouchers come. No frame draws it. */
export const LoadingDesktop: Story = { ...at('desktop'), ...loading };
/** @summary The grey tickets on a phone. No frame draws it. */
export const LoadingMobile: Story = { ...at('mobile'), ...loading };
/** @summary Check this for a refused code: its reason in red under the code box, until the shopper types or picks again. No frame draws it. */
export const RefusedCodeDesktop: Story = { ...at('desktop'), ...refused };
/** @summary The refused code on a phone. No frame draws it. */
export const RefusedCodeMobile: Story = { ...at('mobile'), ...refused };
