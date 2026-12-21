import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, screen, waitFor } from 'storybook/test';
import { cartVoucher, welcomeVoucher } from '@/content/mock/vouchers';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { VoucherTicket } from './voucher-ticket';

const dict = getDictionary('vi');

/**
 * The shared voucher ticket: in the welcome step (desktop `1196:24876`, mobile `1430:29436`) and as
 * a row of the cart's "Mã giảm giá" card (desktop `1097:65807`, mobile `1131:8492`) and in the mobile pop-up (`1135:9015`). Every placement
 * has its "Điều kiện", which opens the voucher's terms.
 */
const meta = {
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3, D4, D8); remove it once fixed.
  parameters: { a11y: { test: 'todo' } },
  title: 'Commerce/VoucherTicket',
  component: VoucherTicket,
  args: { locale: 'vi', dict: dict.voucherTicket },
  // The ticket fills its parent; here the pop-up's content width on each frame.
  decorators: [(Story) => <div className="w-[295px] lg:w-[480px]"><Story /></div>],
} satisfies Meta<typeof VoucherTicket>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Mock data: the welcome voucher a new account gets, 30 days from today as the frames write it. */
const WELCOME = { ...welcomeVoucher, expiresAt: new Date(Date.now() + 30 * 86_400_000 - 60_000).toISOString() };
/** Mock data: the cart frames' voucher, code VIVI10, with the terms text the backend supplies. */
const CART_VOUCHER = cartVoucher;
const GREYED = { ...CART_VOUCHER, usable: false, missing: 40_000 };

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

const plain: Story = {
  args: { voucher: WELCOME },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(WELCOME.title)).toBeVisible();
    await expect(canvas.queryByRole('radio')).not.toBeInTheDocument();
  },
};

const cartRow: Story = {
  args: { voucher: CART_VOUCHER, placement: 'cart', name: 'voucher', onPick: fn() },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('radio', { name: CART_VOUCHER.title })).not.toBeChecked();
    await userEvent.click(canvas.getByRole('radio'));
    await expect(args.onPick).toHaveBeenCalledWith('VIVI10');
  },
};

const picked: Story = {
  args: { voucher: CART_VOUCHER, placement: 'cart', name: 'voucher', picked: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: CART_VOUCHER.title })).toBeChecked();
  },
};

const greyed: Story = {
  args: { voucher: GREYED, placement: 'cart', name: 'voucher', onPick: fn() },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio')).toBeDisabled();
    await expect(canvas.getByRole('button', { name: dict.voucherTicket.conditions })).toBeEnabled();
  },
};

const popup: Story = {
  args: { voucher: CART_VOUCHER, placement: 'popup', name: 'voucher', onPick: fn() },
  play: async ({ canvas, userEvent, args }) => {
    // The pop-up writes the condition alone: no code.
    await expect(canvas.queryByText(/VIVI10/)).not.toBeInTheDocument();
    await expect(canvas.getByText(/Hết hạn lúc/)).toBeVisible();
    await userEvent.click(canvas.getByRole('radio', { name: CART_VOUCHER.title }));
    await expect(args.onPick).toHaveBeenCalledWith('VIVI10');
  },
};

const popupGreyed: Story = {
  args: { voucher: GREYED, placement: 'popup', name: 'voucher', onPick: fn() },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio')).toBeDisabled();
    await expect(canvas.getByRole('button', { name: dict.voucherTicket.conditions })).toBeEnabled();
  },
};

const conditionsOpen: Story = {
  args: { voucher: CART_VOUCHER, placement: 'cart', name: 'voucher' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: dict.voucherTicket.conditions }));
    // The dialog portals out of the story's canvas.
    await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());
    await expect(screen.getByText(CART_VOUCHER.description)).toBeVisible();
  },
};

/** @summary Use this ticket to show a wallet voucher on desktop as the welcome step does: no code, an expiry in days, "Điều kiện" and no radio. Frame 1196:24876. */
export const PlainDesktop: Story = { ...at('desktop'), ...plain };
/** @summary The same ticket on a phone, where the second line also gives the code to type at the cart. Frame 1430:29436. */
export const PlainMobile: Story = { ...at('mobile'), ...plain };
/** @summary Use `placement="cart"` for a row of the cart's voucher card: the code on desktop too, "HSD{date}" and a radio at the right. Frame 1097:65807. */
export const CartRowDesktop: Story = { ...at('desktop'), ...cartRow };
/** @summary The cart row on a phone, 280px wide in the card's sideways row. Frame 1131:8492. */
export const CartRowMobile: Story = { ...at('mobile'), ...cartRow };
/** @summary Pass `picked` for the voucher the cart applies: its radio is filled. Frame 1097:65807. */
export const PickedDesktop: Story = { ...at('desktop'), ...picked };
/** @summary The picked ticket on a phone. Frame 1131:8492. */
export const PickedMobile: Story = { ...at('mobile'), ...picked };
/** @summary A voucher the response marks `usable: false` is drawn faded with a disabled radio, and its "Điều kiện" still opens. No frame draws it in the row (designer gap list). */
export const GreyedDesktop: Story = { ...at('desktop'), ...greyed };
/** @summary The greyed ticket on a phone. */
export const GreyedMobile: Story = { ...at('mobile'), ...greyed };
/** @summary "Điều kiện" opens a dialog with the voucher's title and the terms the backend supplies, with a close button, on desktop. Designer question 24; no frame draws it. */
export const ConditionsOpenDesktop: Story = { ...at('desktop'), ...conditionsOpen };
/** @summary The "Điều kiện" dialog on a phone. */
export const ConditionsOpenMobile: Story = { ...at('mobile'), ...conditionsOpen };
/** @summary Use `placement="popup"` inside the mobile voucher pop-up: the condition alone, "Hết hạn lúc {time} {date}", "Điều kiện" and the radio at the right. Phone only. Frame 1135:9015. */
export const PopupMobile: Story = { ...at('mobile'), ...popup };
/** @summary The pop-up ticket for a voucher that cannot be used yet: faded, radio disabled, "Điều kiện" still opens. Frame 1135:9015 (last ticket). */
export const PopupGreyedMobile: Story = { ...at('mobile'), ...popupGreyed };
