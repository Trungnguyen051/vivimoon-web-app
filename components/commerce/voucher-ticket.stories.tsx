import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import type { Voucher } from '@/lib/api/schemas/cart';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { VoucherTicket } from './voucher-ticket';

const dict = getDictionary('vi');

/**
 * The shared voucher ticket, as the welcome frames draw it: desktop `1196:24876` (no code),
 * mobile `1430:29436` (the code in the second line). "Điều kiện" shows only when the caller
 * gives it something to open; what it opens is the Cart spec's (designer gap 12).
 */
const meta = {
  component: VoucherTicket,
  args: { locale: 'vi', dict: dict.voucherTicket },
  // The ticket fills its parent; here the pop-up's content width on each frame.
  decorators: [(Story) => <div className="w-[295px] lg:w-[480px]"><Story /></div>],
} satisfies Meta<typeof VoucherTicket>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Mock data: the welcome voucher a new account gets, 30 days from today as the frames write it. */
const WELCOME: Voucher = {
  code: 'VIVI10',
  title: 'Giảm 50K cho đơn đầu tiên',
  description: 'Giảm 50.000₫ cho đơn đầu tiên từ 300.000₫',
  type: 'fixed',
  value: 50_000,
  minSpend: 300_000,
  expiresAt: new Date(Date.now() + 30 * 86_400_000 - 60_000).toISOString(),
  status: 'active',
};

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

const plain: Story = {
  args: { voucher: WELCOME },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(WELCOME.title)).toBeVisible();
    await expect(canvas.queryByRole('button', { name: dict.voucherTicket.conditions })).not.toBeInTheDocument();
  },
};

const withConditions: Story = {
  args: { voucher: WELCOME, onShowConditions: fn() },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: dict.voucherTicket.conditions }));
    await expect(args.onShowConditions).toHaveBeenCalledOnce();
  },
};

/** @summary Use this ticket to show a wallet voucher on desktop where nothing explains its terms yet, as the welcome step does: no code, no "Điều kiện". Frame 1196:24876. */
export const PlainDesktop: Story = { ...at('desktop'), ...plain };
/** @summary The same ticket on a phone, where the second line also gives the code to type at the cart. Frame 1430:29436. */
export const PlainMobile: Story = { ...at('mobile'), ...plain };
/** @summary Pass `onShowConditions` when the caller can open the voucher's terms: the blue "Điều kiện" appears beside the expiry on desktop. Frame 1196:24876. */
export const WithConditionsDesktop: Story = { ...at('desktop'), ...withConditions };
/** @summary The ticket with "Điều kiện" on a phone, beside the expiry under the code line. Frame 1430:29436. */
export const WithConditionsMobile: Story = { ...at('mobile'), ...withConditions };
