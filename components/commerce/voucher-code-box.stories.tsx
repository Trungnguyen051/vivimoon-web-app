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
