import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { formatDate, formatPrice, formatTime } from '@/lib/utils/format';
import type { Voucher } from '@/lib/api/schemas/cart';
import { RadioGroup } from '@/components/ui/radio-group';
import { VoucherTicket } from './voucher-ticket';

/** The tickets with a radio sit in the group that holds the pick, as the cart's card and pop-up have them. */
const inGroup = (ticket: React.ReactElement, { picked = null, onPick }: { picked?: string | null; onPick?: (code: string | null) => void } = {}) => (
  <RadioGroup aria-label="Voucher" value={picked} onValueChange={(code) => onPick?.(code)}>{ticket}</RadioGroup>
);

const DAY = 86_400_000;
const inDays = (days: number) => new Date(Date.now() + days * DAY - 1000).toISOString();
const WELCOME: Voucher = {
  code: 'VIVI10', title: 'Giảm 50K cho đơn đầu tiên', description: '', type: 'fixed', value: 50_000, minSpend: 300_000,
  expiresAt: inDays(30), status: 'active',
};
const FREESHIP: Voucher = { code: 'FREESHIP', title: 'Miễn phí vận chuyển', description: '', type: 'shipping', value: 50_000, expiresAt: inDays(1), status: 'active' };

describe('VoucherTicket', () => {
  it.each(locales)('writes the title, the minimum spend in ₫ with the code for mobile, and the days left, in %s', (locale) => {
    const dict = getDictionary(locale).voucherTicket;
    render(<VoucherTicket voucher={WELCOME} locale={locale} dict={dict} />);
    expect(screen.getByText(WELCOME.title)).toBeInTheDocument();
    const second = screen.getByText(fill(dict.minSpend, { amount: formatPrice(300_000, 'VND', locale) }), { exact: false });
    expect(second).toHaveTextContent(`· ${fill(dict.code, { code: 'VIVI10' })}`);
    // The code is the mobile frame's only: CSS hides it from `lg`.
    expect(screen.getByText(`· ${fill(dict.code, { code: 'VIVI10' })}`, { exact: false })).toHaveClass('lg:hidden');
    expect(screen.getByText(fillCount(dict.expires, 30, locale))).toBeInTheDocument();
  });

  it.each(locales)('says any order when there is no minimum, and one day left on its last day, in %s', (locale) => {
    const dict = getDictionary(locale).voucherTicket;
    render(<VoucherTicket voucher={FREESHIP} locale={locale} dict={dict} />);
    expect(screen.getByText(dict.anyOrder, { exact: false })).toBeInTheDocument();
    expect(screen.getByText(fillCount(dict.expires, 1, locale))).toBeInTheDocument();
  });

  it.each(locales.flatMap((locale) => (['welcome', 'cart', 'popup', 'wallet'] as const).map((placement) => [placement, locale] as const)))(
    'opens "Điều kiện voucher" from "Điều kiện" with the ticket and its terms, use buttons in the wallet only, and closes (%s, %s)',
    async (placement, locale) => {
      const dict = getDictionary(locale).voucherTicket;
      const voucher = { ...WELCOME, description: 'The backend\'s text.', terms: ['Áp dụng cho mọi lens.', 'Mỗi tài khoản dùng 1 lần.'] };
      // The wallet leaves `onUse` out until the cart has loaded: its buttons are drawn all the same.
      render(inGroup(<VoucherTicket voucher={voucher} locale={locale} dict={dict} placement={placement} />));
      const button = screen.getByRole('button', { name: dict.conditions });
      expect(button).toHaveAccessibleDescription(WELCOME.title);
      await userEvent.click(button);
      const dialog = await screen.findByRole('dialog', { name: dict.termsTitle });
      // The wallet's card whole, whichever ticket opened it: the title, the code and "HSD {date}".
      expect(within(dialog).getByText(voucher.title)).toBeInTheDocument();
      expect(within(dialog).getByText(`· ${fill(dict.code, { code: voucher.code })}`, { exact: false })).not.toHaveClass('lg:hidden');
      expect(within(dialog).getByText(fill(dict.walletExpiry, { date: formatDate(voucher.expiresAt) }))).toBeInTheDocument();
      expect(within(dialog).getAllByRole('listitem').map((li) => li.textContent)).toEqual(voucher.terms);
      expect(within(dialog).queryByText(voucher.description)).not.toBeInTheDocument();
      expect(within(dialog).queryByRole('radio')).not.toBeInTheDocument();
      for (const name of [dict.use, dict.useNow]) expect(within(dialog).queryAllByRole('button', { name })).toHaveLength(placement === 'wallet' ? 1 : 0);
      await userEvent.click(within(dialog).getByRole('button', { name: dict.close }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    },
  );

  it.each(['welcome', 'cart', 'popup'] as const)('shows the description when the read sends no terms (%s)', async (placement) => {
    const dict = getDictionary('vi').voucherTicket;
    render(inGroup(<VoucherTicket voucher={{ ...WELCOME, description: 'Mô tả của voucher.' }} locale="vi" dict={dict} placement={placement} />));
    await userEvent.click(screen.getByRole('button', { name: dict.conditions }));
    const dialog = await screen.findByRole('dialog', { name: dict.termsTitle });
    expect(within(dialog).getByText('Mô tả của voucher.')).toBeInTheDocument();
    expect(within(dialog).queryByRole('list')).not.toBeInTheDocument();
  });

  describe('as a cart row', () => {
    it.each(locales)('writes the condition and the code, the date as HSD{date}, and a radio at the right, in %s', (locale) => {
      const dict = getDictionary(locale).voucherTicket;
      render(inGroup(<VoucherTicket voucher={WELCOME} locale={locale} dict={dict} placement="cart" />));
      const second = screen.getByText(fill(dict.minSpend, { amount: formatPrice(300_000, 'VND', locale) }), { exact: false });
      expect(second).toHaveTextContent(`· ${fill(dict.code, { code: 'VIVI10' })}`);
      // Unlike the welcome step, the code is not hidden from desktop.
      expect(screen.getByText(`· ${fill(dict.code, { code: 'VIVI10' })}`, { exact: false })).not.toHaveClass('lg:hidden');
      expect(screen.getByText(fill(dict.expiresOn, { date: formatDate(WELCOME.expiresAt) }))).toBeInTheDocument();
      expect(screen.getByRole('radio', { name: WELCOME.title })).not.toBeChecked();
    });

    it('fills the radio of the picked voucher and reports a pick', async () => {
      const dict = getDictionary('vi').voucherTicket;
      const onPick = vi.fn();
      const { rerender } = render(inGroup(<VoucherTicket voucher={WELCOME} locale="vi" dict={dict} placement="cart" />, { onPick }));
      await userEvent.click(screen.getByRole('radio'));
      expect(onPick).toHaveBeenCalledWith('VIVI10');
      rerender(inGroup(<VoucherTicket voucher={WELCOME} locale="vi" dict={dict} placement="cart" />, { picked: WELCOME.code, onPick }));
      expect(screen.getByRole('radio')).toBeChecked();
    });

    it('greys a voucher that is not usable: disabled radio, and "Điều kiện" still opens', async () => {
      const dict = getDictionary('vi').voucherTicket;
      const onPick = vi.fn();
      render(inGroup(<VoucherTicket voucher={{ ...WELCOME, usable: false, missing: 5_000 }} locale="vi" dict={dict} placement="cart" />, { onPick }));
      expect(screen.getByRole('radio')).toHaveAttribute('aria-disabled', 'true');
      await userEvent.click(screen.getByRole('radio'));
      expect(onPick).not.toHaveBeenCalled();
      await userEvent.click(screen.getByRole('button', { name: dict.conditions }));
      expect(await screen.findByRole('dialog', { name: dict.termsTitle })).toBeInTheDocument();
    });
  });

  describe('in the mobile pop-up', () => {
    it.each(locales)('writes the condition alone, "Hết hạn lúc {time} {date}" through the formatters, and a radio at the right, in %s', (locale) => {
      const dict = getDictionary(locale).voucherTicket;
      render(inGroup(<VoucherTicket voucher={WELCOME} locale={locale} dict={dict} placement="popup" />));
      const second = screen.getByText(fill(dict.minSpend, { amount: formatPrice(300_000, 'VND', locale) }), { exact: false });
      expect(second).not.toHaveTextContent(fill(dict.code, { code: 'VIVI10' }));
      expect(screen.getByText(fill(dict.expiresAt, { time: formatTime(WELCOME.expiresAt, locale, 'Asia/Ho_Chi_Minh'), date: formatDate(WELCOME.expiresAt) }))).toBeInTheDocument();
      expect(screen.getByRole('radio', { name: WELCOME.title })).not.toBeChecked();
    });

    it('greys a voucher that is not usable and still opens "Điều kiện"', async () => {
      const dict = getDictionary('vi').voucherTicket;
      render(inGroup(<VoucherTicket voucher={{ ...WELCOME, usable: false, missing: 5_000 }} locale="vi" dict={dict} placement="popup" />));
      expect(screen.getByRole('radio')).toHaveAttribute('aria-disabled', 'true');
      await userEvent.click(screen.getByRole('button', { name: dict.conditions }));
      expect(await screen.findByRole('dialog', { name: dict.termsTitle })).toBeInTheDocument();
    });
  });

  it('shows no radio in the welcome step', () => {
    render(<VoucherTicket voucher={WELCOME} locale="vi" dict={getDictionary('vi').voucherTicket} />);
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });
});

describe('in the Voucher Wallet', () => {
  const ACTIVE: Voucher = { ...WELCOME, terms: ['Áp dụng cho mọi lens.', 'Mỗi tài khoản dùng 1 lần.'], expiresAt: '2099-12-31T00:00:00.000Z' };
  const SOON: Voucher = { ...ACTIVE, daysLeft: 2 };
  const USED: Voucher = { ...ACTIVE, status: 'used', usedOn: { orderId: 'order-9', orderCode: 'VV001240', usedAt: '2026-11-15T05:00:00.000Z' } };
  const EXPIRED: Voucher = { ...ACTIVE, status: 'expired', expiresAt: '2020-01-01T00:00:00.000Z' };
  const STATES = { active: ACTIVE, soon: SOON, used: USED, expired: EXPIRED } as const;
  const wallet = (voucher: Voucher, locale: 'vi' | 'en', extra: Partial<React.ComponentProps<typeof VoucherTicket>> = {}) =>
    render(<VoucherTicket voucher={voucher} locale={locale} dict={getDictionary(locale).voucherTicket} placement="wallet" usedHref="/orders/order-9" {...extra} />);

  it.each(locales)('writes title, condition and code on both widths, "HSD {date}", "Điều kiện" and "Dùng" for a usable voucher, in %s', async (locale) => {
    const dict = getDictionary(locale).voucherTicket;
    const onUse = vi.fn();
    wallet(ACTIVE, locale, { onUse });
    expect(screen.getByText(ACTIVE.title)).toBeInTheDocument();
    const second = screen.getByText(fill(dict.minSpend, { amount: formatPrice(300_000, 'VND', locale) }), { exact: false });
    expect(second).toHaveTextContent(`· ${fill(dict.code, { code: 'VIVI10' })}`);
    expect(screen.getByText(`· ${fill(dict.code, { code: 'VIVI10' })}`, { exact: false })).not.toHaveClass('lg:hidden');
    expect(screen.getByText(fill(dict.walletExpiry, { date: formatDate(ACTIVE.expiresAt) }))).not.toHaveClass('text-red-2');
    expect(screen.getByRole('button', { name: dict.conditions })).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: dict.use }));
    expect(onUse).toHaveBeenCalledWith(ACTIVE);
  });

  it('turns "Dùng" (card and pop-up) and "Sử dụng ngay" off while there is no `onUse`', async () => {
    const dict = getDictionary('vi').voucherTicket;
    wallet(ACTIVE, 'vi');
    expect(screen.getByRole('button', { name: dict.use })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: dict.conditions }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('button', { name: dict.useNow })).toBeDisabled();
    expect(within(dialog).getByRole('button', { name: dict.use })).toBeDisabled();
  });

  it.each(locales)('writes "Còn {n} ngày · HSD {date}" in red when the API sends daysLeft, in %s', (locale) => {
    const dict = getDictionary(locale).voucherTicket;
    wallet(SOON, locale);
    const line = screen.getByText(`${fillCount(dict.daysLeft, 2, locale)} · ${fill(dict.walletExpiry, { date: formatDate(SOON.expiresAt) })}`);
    expect(line).toHaveClass('text-red-2');
  });

  it.each(locales)('fades a used voucher: the order it went to as a link, a grey "Đã dùng" pill and no "Dùng", in %s', (locale) => {
    const dict = getDictionary(locale).voucherTicket;
    wallet(USED, locale);
    const link = screen.getByRole('link', { name: fill(dict.usedOn, { code: 'VV001240', date: formatDate(USED.usedOn!.usedAt) }) });
    expect(link).toHaveAttribute('href', '/orders/order-9');
    expect(screen.getByText(dict.usedPill)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: dict.use })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: dict.conditions })).toBeInTheDocument();
  });

  it.each(locales)('fades an expired voucher: its HSD and a grey "Hết hạn" pill, no "Dùng", in %s', (locale) => {
    const dict = getDictionary(locale).voucherTicket;
    wallet(EXPIRED, locale);
    expect(screen.getByText(fill(dict.walletExpiry, { date: formatDate(EXPIRED.expiresAt) }))).toBeInTheDocument();
    expect(screen.getByText(dict.expiredPill)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: dict.use })).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('an expired voucher is not red, even if the read carries daysLeft', () => {
    const dict = getDictionary('vi').voucherTicket;
    wallet({ ...EXPIRED, daysLeft: 1 }, 'vi');
    expect(screen.getByText(fill(dict.walletExpiry, { date: formatDate(EXPIRED.expiresAt) }))).not.toHaveClass('text-red-2');
  });

  it.each(locales)('opens the terms pop-up from "Điều kiện" with the ticket, the terms as a list and "Sử dụng ngay" for a usable one, in %s', async (locale) => {
    const dict = getDictionary(locale).voucherTicket;
    const onUse = vi.fn();
    wallet(ACTIVE, locale, { onUse });
    await userEvent.click(screen.getByRole('button', { name: dict.conditions }));
    const dialog = await screen.findByRole('dialog', { name: dict.termsTitle });
    const items = within(within(dialog).getByRole('list')).getAllByRole('listitem').map((li) => li.textContent);
    expect(items).toEqual(ACTIVE.terms);
    // The ticket again as the frames draw it: its title, its own "Điều kiện" (drawn, inert) and "Dùng".
    expect(within(dialog).getByText(ACTIVE.title)).toBeInTheDocument();
    expect(within(dialog).getByText(dict.conditions)).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: dict.conditions })).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: dict.useNow }));
    expect(onUse).toHaveBeenCalledWith(ACTIVE);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('the pop-up ticket\'s "Dùng" does what "Sử dụng ngay" does: hands the voucher on and closes the pop-up', async () => {
    const dict = getDictionary('vi').voucherTicket;
    const onUse = vi.fn();
    wallet(ACTIVE, 'vi', { onUse });
    await userEvent.click(screen.getByRole('button', { name: dict.conditions }));
    const dialog = await screen.findByRole('dialog', { name: dict.termsTitle });
    await userEvent.click(within(dialog).getByRole('button', { name: dict.use }));
    expect(onUse).toHaveBeenCalledWith(ACTIVE);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it.each(['used', 'expired'] as const)('opens the terms of a %s voucher without "Sử dụng ngay"', async (state) => {
    const dict = getDictionary('vi').voucherTicket;
    wallet(STATES[state], 'vi');
    await userEvent.click(screen.getByRole('button', { name: dict.conditions }));
    const dialog = await screen.findByRole('dialog', { name: dict.termsTitle });
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(ACTIVE.terms!.length);
    expect(within(dialog).queryByRole('button', { name: dict.useNow })).not.toBeInTheDocument();
  });

  it('draws the pop-up ticket of a used voucher with the order it went to, as the card does', async () => {
    const dict = getDictionary('vi').voucherTicket;
    wallet(USED, 'vi');
    await userEvent.click(screen.getByRole('button', { name: dict.conditions }));
    const dialog = await screen.findByRole('dialog', { name: dict.termsTitle });
    expect(within(dialog).getByRole('link', { name: /VV001240/ })).toHaveAttribute('href', '/orders/order-9');
  });

  it.each([[undefined], [[]]])('shows the voucher\'s description when its terms are %j', async (terms) => {
    const dict = getDictionary('vi').voucherTicket;
    wallet({ ...ACTIVE, terms, description: 'Mô tả của voucher.' }, 'vi');
    await userEvent.click(screen.getByRole('button', { name: dict.conditions }));
    const dialog = await screen.findByRole('dialog', { name: dict.termsTitle });
    expect(within(dialog).getByText('Mô tả của voucher.')).toBeInTheDocument();
    expect(within(dialog).queryByRole('list')).not.toBeInTheDocument();
  });
});
