import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, screen, waitFor, within } from 'storybook/test';
import { cartVoucher, welcomeVoucher } from '@/content/mock/vouchers';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { formatDate } from '@/lib/utils/format';
import { RadioGroup } from '@/components/ui/radio-group';
import { VoucherTicket } from './voucher-ticket';

const dict = getDictionary('vi');

/**
 * The shared voucher ticket: in the welcome step (desktop `1196:24876`, mobile `1430:29436`) and as
 * a row of the cart's "Mã giảm giá" card (desktop `1097:65807`, mobile `1131:8492`) and in the mobile pop-up (`1135:9015`). Every placement
 * has its "Điều kiện", which opens the "Điều kiện voucher" pop-up (`1296:30483`, `1355:27125`).
 */
const meta = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2, D3, D4, D8); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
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

/** Mock data: wallet vouchers as the wallet read sends them, on fixed dates so the pictures never change (`daysLeft` is the API's number). */
const WALLET_ACTIVE = { ...CART_VOUCHER, expiresAt: '2026-12-31T00:00:00.000Z', terms: [
  'Áp dụng cho tất cả lens và phụ kiện Vivimoon.',
  'Giá trị đơn tối thiểu 300.000đ (tính sau giảm giá sản phẩm, trước phí vận chuyển).',
  'Giảm 10%, tối đa 30.000đ / đơn.',
  'Mỗi tài khoản dùng 1 lần. Không áp dụng cùng voucher giảm giá khác (được dùng cùng voucher Freeship).',
  'Hạn sử dụng: 23:59 31/12/2026.',
] };
const WALLET_SOON = { ...WALLET_ACTIVE, expiresAt: '2026-12-23T00:00:00.000Z', daysLeft: 2 };
const WALLET_USED = { ...WALLET_ACTIVE, status: 'used' as const, usedOn: { orderId: 'order-seed-4', orderCode: 'VV001240', usedAt: '2026-11-15T05:00:00.000Z' } };
const WALLET_EXPIRED = { ...WALLET_ACTIVE, status: 'expired' as const, expiresAt: '2026-11-30T00:00:00.000Z' };

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

const onPick = fn();
/** The cart's and the pop-up's tickets draw a radio, so they sit in a group that holds the pick, as `VoucherCard` has it. */
const inGroup = (picked: string | null = null): Pick<Story, 'decorators'> => ({
  decorators: [(Story) => <RadioGroup aria-label={dict.cart.voucher.list} value={picked} onValueChange={onPick}><Story /></RadioGroup>],
});

const plain: Story = {
  args: { voucher: WELCOME },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(WELCOME.title)).toBeVisible();
    await expect(canvas.queryByRole('radio')).not.toBeInTheDocument();
  },
};

const cartRow: Story = {
  args: { voucher: CART_VOUCHER, placement: 'cart' },
  ...inGroup(),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('radio', { name: CART_VOUCHER.title })).not.toBeChecked();
    await userEvent.click(canvas.getByRole('radio'));
    await expect(onPick).toHaveBeenCalledWith('VIVI10');
  },
};

const picked: Story = {
  args: { voucher: CART_VOUCHER, placement: 'cart' },
  ...inGroup(CART_VOUCHER.code),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: CART_VOUCHER.title })).toBeChecked();
  },
};

const greyed: Story = {
  args: { voucher: GREYED, placement: 'cart' },
  ...inGroup(),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio')).toHaveAttribute('aria-disabled', 'true');
    await expect(canvas.getByRole('button', { name: dict.voucherTicket.conditions })).toBeEnabled();
  },
};

const popup: Story = {
  args: { voucher: CART_VOUCHER, placement: 'popup' },
  ...inGroup(),
  play: async ({ canvas, userEvent }) => {
    // The pop-up writes the condition alone: no code.
    await expect(canvas.queryByText(/VIVI10/)).not.toBeInTheDocument();
    await expect(canvas.getByText(/Hết hạn lúc/)).toBeVisible();
    await userEvent.click(canvas.getByRole('radio', { name: CART_VOUCHER.title }));
    await expect(onPick).toHaveBeenCalledWith('VIVI10');
  },
};

const popupGreyed: Story = {
  args: { voucher: GREYED, placement: 'popup' },
  ...inGroup(),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio')).toHaveAttribute('aria-disabled', 'true');
    await expect(canvas.getByRole('button', { name: dict.voucherTicket.conditions })).toBeEnabled();
  },
};

/** The open pop-up's title size and the gap between its terms, as `1296:30483` and `1355:27125` draw them. Retried: the pop-up scales in. */
const expectTitleAndTerms = async (frame: unknown) => {
  const { title, gap } = frame === 'mobile' ? { title: '24px', gap: 16 } : { title: '32px', gap: 8 };
  await expect(getComputedStyle(screen.getByRole('heading', { name: dict.voucherTicket.termsTitle })).fontSize).toBe(title);
  const [first, second] = screen.getAllByRole('listitem');
  await waitFor(() => expect(Math.round(second.getBoundingClientRect().top - first.getBoundingClientRect().bottom)).toBe(gap));
};

/**
 * The ticket in the wallet's pop-up stays in its column on phones of 375 and 360: "Dùng" is whole at the kit's phone size,
 * no text runs under it, and the date is not broken in two. On a short screen the ticket and the terms scroll and "Sử dụng ngay" stays in the pop-up.
 */
const expectTicketInColumn = async () => {
  const dialog = screen.getByRole('dialog');
  const scrolled = within(dialog).getByRole('group', { name: dict.voucherTicket.termsTitle });
  const ticket = scrolled.firstElementChild as HTMLElement;
  // The longest thing the backend can send in the row: a code with nowhere to break. Put back at the end, as the picture has it.
  const code = within(ticket).getByText(new RegExp(WALLET_ACTIVE.code)).lastChild as Text;
  const written = code.data;
  code.data = 'M'.repeat(24);
  const use = within(ticket).getByRole('button', { name: dict.voucherTicket.use });
  for (const phone of [375, 360]) {
    // The pop-up keeps 16px on each side of the screen and 24px of its own.
    dialog.style.width = `${phone - 32}px`;
    await waitFor(() => expect(Math.round(ticket.getBoundingClientRect().width)).toBe(phone - 80));
    await expect(use.getBoundingClientRect().right).toBeLessThan(ticket.getBoundingClientRect().right);
    await expect(use.offsetHeight).toBe(32);
    await expect(getComputedStyle(use).fontSize).toBe('14px');
    await expect(getComputedStyle(within(ticket).getByText(WALLET_ACTIVE.title)).fontSize).toBe('18px');
    await expect(use.scrollWidth).toBeLessThanOrEqual(use.clientWidth);
    for (const text of ticket.querySelectorAll('p, span')) {
      const range = document.createRange();
      range.selectNodeContents(text);
      await expect(range.getBoundingClientRect().right).toBeLessThanOrEqual(use.getBoundingClientRect().left);
    }
    const day = formatDate(WALLET_ACTIVE.expiresAt);
    const expiry = within(ticket).getByText(new RegExp(day)).firstChild!;
    const date = document.createRange();
    date.setStart(expiry, expiry.textContent!.indexOf(day));
    date.setEnd(expiry, expiry.textContent!.length);
    await expect(date.getClientRects()).toHaveLength(1);
  }
  code.data = written;
  await expect(getComputedStyle(dialog).maxHeight).toBe(`${window.innerHeight - 64}px`);
  await expect(getComputedStyle(scrolled).overflowY).toBe('auto');
  dialog.style.maxHeight = '320px';
  await expect(screen.getByRole('button', { name: dict.voucherTicket.useNow }).getBoundingClientRect().bottom).toBeLessThanOrEqual(dialog.getBoundingClientRect().bottom);
  dialog.style.width = '';
  dialog.style.maxHeight = '';
};

const conditionsOpen: Story = {
  args: { voucher: WALLET_ACTIVE, placement: 'cart' },
  ...inGroup(),
  play: async ({ canvas, userEvent, globals }) => {
    await userEvent.click(canvas.getByRole('button', { name: dict.voucherTicket.conditions }));
    // The dialog portals out of the story's canvas.
    await waitFor(() => expect(screen.getByRole('dialog', { name: dict.voucherTicket.termsTitle })).toBeVisible());
    await expectTitleAndTerms(globals.viewport?.value);
    const dialog = within(screen.getByRole('dialog'));
    // The part that scrolls on a short screen is there for a Tab, and does not take the first focus.
    await expect(dialog.getByRole('group', { name: dict.voucherTicket.termsTitle })).toHaveAttribute('tabindex', '0');
    await waitFor(() => expect(dialog.getByRole('button', { name: dict.voucherTicket.close })).toHaveFocus());
    await expect(dialog.getAllByRole('listitem')).toHaveLength(WALLET_ACTIVE.terms.length);
    await expect(dialog.queryByRole('button', { name: dict.voucherTicket.use })).not.toBeInTheDocument();
    await expect(dialog.queryByRole('button', { name: dict.voucherTicket.useNow })).not.toBeInTheDocument();
  },
};

const wallet = (voucher: typeof WALLET_ACTIVE, extra: Partial<Story['args']> = {}): Story => ({
  args: { voucher, placement: 'wallet', onUse: fn(), usedHref: '/vi/account/orders/order-seed-4', ...extra },
  // A wallet card is a grid column: 343px on a phone, 490px on desktop.
  decorators: [(Story) => <div className="w-[343px] max-w-[calc(100vw-2rem)] lg:w-[490px]"><Story /></div>],
});

const walletUsable: Story = {
  ...wallet(WALLET_ACTIVE),
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText(`HSD ${formatDate(WALLET_ACTIVE.expiresAt)}`)).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: dict.voucherTicket.use }));
    await expect(args.onUse).toHaveBeenCalledWith(WALLET_ACTIVE);
  },
};

const walletSoon: Story = {
  ...wallet(WALLET_SOON),
  play: async ({ canvas }) => {
    await expect(canvas.getByText(`Còn 2 ngày · HSD ${formatDate(WALLET_SOON.expiresAt)}`)).toHaveClass('text-red-2');
  },
};

const walletUsed: Story = {
  ...wallet(WALLET_USED),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: /Đã dùng cho đơn #VV001240/ })).toHaveAttribute('href', '/vi/account/orders/order-seed-4');
    await expect(canvas.getByText(dict.voucherTicket.usedPill)).toBeVisible();
    await expect(canvas.queryByRole('button', { name: dict.voucherTicket.use })).not.toBeInTheDocument();
  },
};

const walletExpired: Story = {
  ...wallet(WALLET_EXPIRED),
  play: async ({ canvas }) => {
    await expect(canvas.getByText(dict.voucherTicket.expiredPill)).toBeVisible();
    await expect(canvas.queryByRole('button', { name: dict.voucherTicket.use })).not.toBeInTheDocument();
  },
};

const walletTerms: Story = {
  ...wallet(WALLET_ACTIVE),
  play: async ({ canvas, userEvent, globals }) => {
    await userEvent.click(canvas.getByRole('button', { name: dict.voucherTicket.conditions }));
    await waitFor(() => expect(screen.getByRole('dialog', { name: dict.voucherTicket.termsTitle })).toBeVisible());
    if (globals.viewport?.value === 'mobile') await expectTicketInColumn();
    await expectTitleAndTerms(globals.viewport?.value);
    await expect(screen.getAllByRole('listitem')).toHaveLength(WALLET_ACTIVE.terms.length);
    await expect(screen.getByRole('button', { name: dict.voucherTicket.useNow })).toBeVisible();
    // The pop-up draws the ticket again with its own "Dùng" (and an inert "Điều kiện").
    await expect(within(screen.getByRole('dialog')).getByRole('button', { name: dict.voucherTicket.use })).toBeVisible();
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
/** @summary The voucher the cart applies: its group's value is the voucher's code, so its radio is filled. Frame 1097:65807. */
export const PickedDesktop: Story = { ...at('desktop'), ...picked };
/** @summary The picked ticket on a phone. Frame 1131:8492. */
export const PickedMobile: Story = { ...at('mobile'), ...picked };
/** @summary A voucher the response marks `usable: false` is drawn faded with a disabled radio, and its "Điều kiện" still opens. No frame draws it in the row (designer gap list). */
export const GreyedDesktop: Story = { ...at('desktop'), ...greyed };
/** @summary The greyed ticket on a phone. */
export const GreyedMobile: Story = { ...at('mobile'), ...greyed };
/** @summary Outside the wallet (here a cart row) "Điều kiện" opens the wallet's "Điều kiện voucher" pop-up without "Dùng" and "Sử dụng ngay": there is nothing for them to do. Frame 1296:30483, designer answer 24. */
export const ConditionsOpenDesktop: Story = { ...at('desktop'), ...conditionsOpen };
/** @summary The same pop-up without its use buttons on a phone, 343px wide. Frame 1355:27125. */
export const ConditionsOpenMobile: Story = { ...at('mobile'), ...conditionsOpen };
/** @summary Use `placement="popup"` inside the mobile voucher pop-up: the condition alone, "Hết hạn lúc {time} {date}", "Điều kiện" and the radio at the right. Phone only. Frame 1135:9015. */
export const PopupMobile: Story = { ...at('mobile'), ...popup };
/** @summary The pop-up ticket for a voucher that cannot be used yet: faded, radio disabled, "Điều kiện" still opens. Frame 1135:9015 (last ticket). */
export const PopupGreyedMobile: Story = { ...at('mobile'), ...popupGreyed };

/** @summary Use `placement="wallet"` for a card of the Voucher Wallet on desktop: the cart's ticket with "Dùng" where the radio is, the code on both widths and "HSD {date}". Frame 1296:29766. */
export const WalletDesktop: Story = { ...at('desktop'), ...walletUsable };
/** @summary The wallet card on a phone, one to a row. Frame 1355:26582. */
export const WalletMobile: Story = { ...at('mobile'), ...walletUsable };
/** @summary A voucher the API says is close to expiry (`daysLeft`): the expiry line is red and reads "Còn {n} ngày · HSD {date}". Frame 1296:29824. */
export const WalletExpiringDesktop: Story = { ...at('desktop'), ...walletSoon };
/** @summary The expiring card on a phone. Frame 1355:26643. */
export const WalletExpiringMobile: Story = { ...at('mobile'), ...walletSoon };
/** @summary A used voucher is faded, names the order it went to as a link and wears a grey "Đã dùng" pill instead of "Dùng". Frame 1296:30469. */
export const WalletUsedDesktop: Story = { ...at('desktop'), ...walletUsed };
/** @summary The used card on a phone. Frame 1355:27110. */
export const WalletUsedMobile: Story = { ...at('mobile'), ...walletUsed };
/** @summary An expired voucher is faded with its "HSD {date}" and a grey "Hết hạn" pill. Not drawn in a frame (spec default 13). */
export const WalletExpiredDesktop: Story = { ...at('desktop'), ...walletExpired };
/** @summary The expired card on a phone. Not drawn in a frame. */
export const WalletExpiredMobile: Story = { ...at('mobile'), ...walletExpired };
/** @summary "Điều kiện" on a wallet card opens "Điều kiện voucher": the ticket again, the terms as a list and "Sử dụng ngay"; the ticket has its own "Dùng" and an inert "Điều kiện". Frame 1296:30483. */
export const WalletTermsDesktop: Story = { ...at('desktop'), ...walletTerms };
/** @summary The terms pop-up on a phone, 343px wide: its ticket is the desktop card, whose text wraps beside "Dùng". Frame 1355:27125. */
export const WalletTermsMobile: Story = { ...at('mobile'), ...walletTerms };
