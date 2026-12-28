import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, waitFor } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { VoucherCodeBox } from './voucher-code-box';

const dict = getDictionary('vi').cart.voucher;

/** The code box shared by the cart's "Mã giảm giá" card and the mobile voucher pop-up (frames 1097:60296, 1135:9015). */
const meta = {
  title: 'Commerce/VoucherCodeBox',
  component: VoucherCodeBox,
  args: { dict, error: undefined, onApply: fn(), onType: fn() },
  decorators: [(Story) => <div className="w-[311px] max-w-full lg:w-[454px]"><Story /></div>],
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
// Contrast rule off on the wallet stories (not WalletKept, which has no violation) until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2, white on the gold "Lưu" button once a code is typed; WalletRefusedMobile also draws #D42E2E on the cream box, 4.36:1, D10); remove it once fixed.
const walletA11y = { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } } as const;
const wallet = (words: { placeholder: string; button: string }): Story => ({
  args: { variant: 'wallet', dict: { label: walletWords.label, placeholder: words.placeholder, apply: words.button } },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('button', { name: words.button })).toBeDisabled();
    await expect(canvas.getByPlaceholderText(words.placeholder)).toBeVisible();
    await userEvent.type(canvas.getByLabelText(walletWords.label), 'VIVI15');
    await expect(canvas.getByRole('button', { name: words.button })).toBeEnabled();
    await userEvent.click(canvas.getByRole('button', { name: words.button }));
    await expect(args.onApply).toHaveBeenCalledWith('VIVI15');
    // `onApply` did not answer that the code was kept: the code stays for the member to fix.
    await expect(canvas.getByLabelText(walletWords.label)).toHaveValue('VIVI15');
  },
});
const walletRefused = (words: { placeholder: string; button: string }): Story => ({
  args: { variant: 'wallet', dict: { label: walletWords.label, placeholder: words.placeholder, apply: words.button }, errorText: walletWords.errors.not_found },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText(walletWords.label), 'WWWWW');
    await expect(canvas.getByRole('alert')).toHaveTextContent(walletWords.errors.not_found);
    await expect(canvas.getByLabelText(walletWords.label)).toBeInvalid();
    await expect(args.onType).toHaveBeenCalled();
  },
});
const walletKept = (words: { placeholder: string; button: string }): Story => ({
  args: { variant: 'wallet', dict: { label: walletWords.label, placeholder: words.placeholder, apply: words.button }, onApply: fn(async () => true) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText(walletWords.label), 'VIVI15');
    await userEvent.click(canvas.getByRole('button', { name: words.button }));
    // A kept code empties the box, keeps the cursor in it and turns the button off again.
    await waitFor(() => expect(canvas.getByLabelText(walletWords.label)).toHaveValue(''));
    await expect(canvas.getByLabelText(walletWords.label)).toHaveFocus();
    await expect(canvas.getByRole('button', { name: words.button })).toBeDisabled();
  },
});

/** @summary Use `variant="wallet"` for the Voucher Wallet's code box on desktop: a grey box, "Nhập mã giảm giá" and "Lưu voucher", off until a code is typed. Frame 1296:29746. */
export const WalletDesktop: Story = { parameters: walletA11y, ...at('desktop'), ...wallet(walletWords.desktop), decorators: [(Story) => <div className="w-[1000px]"><Story /></div>] };
/** @summary The wallet's code box on a phone: a cream box, "Nhập mã voucher" and "Lưu". Frame 1355:27072. */
export const WalletMobile: Story = { parameters: walletA11y, ...at('mobile'), ...wallet(walletWords.mobile), decorators: [(Story) => <div className="w-[343px] max-w-[calc(100vw-2rem)]"><Story /></div>] };
/** @summary Pass `errorText` to the wallet's box for a code the wallet refused: the line under the field in red and the field's red border. Frame 1296:29847. */
export const WalletRefusedDesktop: Story = { parameters: walletA11y, ...at('desktop'), ...walletRefused(walletWords.desktop), decorators: [(Story) => <div className="w-[1000px]"><Story /></div>] };
/** @summary The refused code in the wallet's box on a phone (its red line on the cream box is 4.36:1, the Figma colour): the line is 12px and the button sits level with the field's bottom. Frame 1355:26667. */
export const WalletRefusedMobile: Story = { parameters: walletA11y, ...at('mobile'), ...walletRefused(walletWords.mobile), decorators: [(Story) => <div className="w-[343px] max-w-[calc(100vw-2rem)]"><Story /></div>] };
/** @summary Have `onApply` answer `true` when the wallet kept the code: the box empties and keeps the cursor. */
export const WalletKept: Story = { ...at('desktop'), ...walletKept(walletWords.desktop), decorators: [(Story) => <div className="w-[1000px]"><Story /></div>] };
