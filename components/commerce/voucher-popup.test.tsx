import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { formatPrice } from '@/lib/utils/format';
import { cartVoucher, vouchers } from '@/content/mock/vouchers';
import type { Voucher } from '@/lib/api/schemas/cart';
import { VoucherPopup } from './voucher-popup';

const usable = vouchers.find((v) => v.code === 'NEW30')!;
const show = (list: Voucher[], locale: (typeof locales)[number], onPick = vi.fn()) => render(
  <VoucherPopup open onOpenChange={() => {}} vouchers={list} applied={undefined} error={undefined} onClearError={vi.fn()} guest={false}
    currency="VND" locale={locale} dict={getDictionary(locale)} onPick={onPick} onSignIn={vi.fn()} />,
);

describe('VoucherPopup — "Mua thêm … để sử dụng mã cuối"', () => {
  it.each(locales)('shows the amount still missing when the last ticket is greyed and gives one, in %s', (locale) => {
    show([usable, { ...cartVoucher, usable: false, missing: 110_000 }], locale);
    expect(screen.getByText(fill(getDictionary(locale).cart.voucher.lastMissing, { amount: formatPrice(110_000, 'VND', locale) }))).toBeInTheDocument();
  });

  it.each(locales)('is left out when the last ticket is usable, or greyed with no amount, in %s', (locale) => {
    const stem = getDictionary(locale).cart.voucher.lastMissing.split('{amount}')[0];
    const { unmount } = show([{ ...cartVoucher, usable: false, missing: 5 }, usable], locale);
    expect(screen.queryByText(stem, { exact: false })).not.toBeInTheDocument();
    unmount();
    show([usable, { ...cartVoucher, usable: false }], locale);
    expect(screen.queryByText(stem, { exact: false })).not.toBeInTheDocument();
  });
});

describe('VoucherPopup: "Điều kiện" of a ticket', () => {
  it('leaves a half-typed code in its box', async () => {
    const dict = getDictionary('vi');
    show([usable], 'vi');
    await userEvent.type(screen.getByRole('textbox'), 'ABC');
    await userEvent.click(screen.getByRole('button', { name: dict.voucherTicket.conditions }));
    await screen.findByRole('dialog', { name: dict.voucherTicket.termsTitle });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: dict.voucherTicket.termsTitle })).not.toBeInTheDocument());
    expect(screen.getByRole('textbox')).toHaveValue('ABC');
  });
});

describe('VoucherPopup: the vouchers from the keyboard', () => {
  it('are one named group whose arrow keys skip a greyed voucher and pick the next', async () => {
    const dict = getDictionary('vi');
    const onPick = vi.fn();
    const [first, last] = vouchers.filter((v) => v.code !== cartVoucher.code);
    show([first, { ...cartVoucher, usable: false }, last], 'vi', onPick);
    expect(screen.getByRole('radiogroup', { name: dict.cart.voucher.list })).toBeInTheDocument();
    const radio = (v: Voucher) => screen.getByRole('radio', { name: v.title });
    // The pop-up puts focus on its code box as it opens; go to the vouchers after that.
    await waitFor(() => expect(screen.getByRole('textbox')).toHaveFocus());
    radio(first).focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(radio(last)).toHaveFocus();
    expect(onPick.mock.calls).toEqual([[last.code]]);
    await userEvent.click(radio(cartVoucher));
    expect(onPick).toHaveBeenCalledTimes(1);
  });
});
