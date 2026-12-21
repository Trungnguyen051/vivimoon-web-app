import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { VoucherCodeBox } from './voucher-code-box';

const dict = getDictionary('vi').cart.voucher;

/** The code box shared by the cart's "Mã giảm giá" card and the mobile voucher pop-up (frames 1097:60296, 1135:9015). */
const meta = {
  title: 'Commerce/VoucherCodeBox',
  component: VoucherCodeBox,
  args: { dict, error: undefined, onApply: fn(), onType: fn() },
  decorators: [(Story) => <div className="w-[311px] lg:w-[454px]"><Story /></div>],
} satisfies Meta<typeof VoucherCodeBox>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

const typing: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('button', { name: dict.apply })).toBeDisabled();
    await userEvent.type(canvas.getByLabelText(dict.label), 'vivi10');
    await expect(args.onType).toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: dict.apply }));
    await expect(args.onApply).toHaveBeenCalledWith('vivi10');
  },
};

const refused: Story = {
  args: { error: { code: 'EXPIRED50', reason: 'expired' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(fill(dict.errors.expired, { code: 'EXPIRED50' }));
    await expect(canvas.getByLabelText(dict.label)).toBeInvalid();
  },
};

/** @summary Use it for a voucher code field: the label, the input and "Áp dụng", disabled until something is typed. Inside `VoucherCard` and `VoucherPopup`, not on its own. */
export const DefaultDesktop: Story = { ...at('desktop'), ...typing };
/** @summary The code box on a phone. */
export const DefaultMobile: Story = { ...at('mobile'), ...typing };
/** @summary Pass `error` for a refused code: its reason in red under the box. */
export const RefusedDesktop: Story = { ...at('desktop'), ...refused };
/** @summary The refused code on a phone. */
export const RefusedMobile: Story = { ...at('mobile'), ...refused };

const walletWords = getDictionary('vi').vouchers.code;
const wallet = (words: { placeholder: string; button: string }): Story => ({
  args: { variant: 'wallet', dict: { label: walletWords.label, placeholder: words.placeholder, apply: words.button }, placeholder: undefined, buttonOff: true },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: words.button })).toBeDisabled();
    await expect(canvas.getByPlaceholderText(words.placeholder)).toBeVisible();
    await userEvent.type(canvas.getByLabelText(walletWords.label), 'VIVI15');
    // Saving a code is not built yet: the button stays off with a code typed.
    await expect(canvas.getByRole('button', { name: words.button })).toBeDisabled();
  },
});

/** @summary Use `variant="wallet"` for the Voucher Wallet's code box on desktop: a grey box, "Nhập mã giảm giá" and "Lưu voucher", off until saving a code is built. Frame 1296:29746. */
export const WalletDesktop: Story = { ...at('desktop'), ...wallet(walletWords.desktop), decorators: [(Story) => <div className="w-[1000px]"><Story /></div>] };
/** @summary The wallet's code box on a phone: a cream box, "Nhập mã voucher" and "Lưu". Frame 1355:27072. */
export const WalletMobile: Story = { ...at('mobile'), ...wallet(walletWords.mobile), decorators: [(Story) => <div className="w-[343px]"><Story /></div>] };
