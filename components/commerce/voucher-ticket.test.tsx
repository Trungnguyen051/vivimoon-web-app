import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { formatDate, formatPrice, formatTime } from '@/lib/utils/format';
import type { Voucher } from '@/lib/api/schemas/cart';
import { VoucherTicket } from './voucher-ticket';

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

  it.each(locales)('opens the voucher\'s title and terms from "Điều kiện" and closes, in every placement, in %s', async (locale) => {
    const dict = getDictionary(locale).voucherTicket;
    const voucher = { ...WELCOME, description: 'Terms: the backend\'s text.' };
    for (const placement of ['welcome', 'cart'] as const) {
      const { unmount } = render(<VoucherTicket voucher={voucher} locale={locale} dict={dict} placement={placement} />);
      const button = screen.getByRole('button', { name: dict.conditions });
      expect(button).toHaveAccessibleDescription(WELCOME.title);
      await userEvent.click(button);
      const dialog = await screen.findByRole('dialog');
      expect(within(dialog).getByText(voucher.title)).toBeInTheDocument();
      expect(within(dialog).getByText(voucher.description)).toBeInTheDocument();
      await userEvent.click(within(dialog).getByRole('button', { name: dict.close }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      unmount();
    }
  });

  describe('as a cart row', () => {
    it.each(locales)('writes the condition and the code, the date as HSD{date}, and a radio at the right, in %s', (locale) => {
      const dict = getDictionary(locale).voucherTicket;
      render(<VoucherTicket voucher={WELCOME} locale={locale} dict={dict} placement="cart" name="v" />);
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
      const { rerender } = render(<VoucherTicket voucher={WELCOME} locale="vi" dict={dict} placement="cart" name="v" onPick={onPick} />);
      await userEvent.click(screen.getByRole('radio'));
      expect(onPick).toHaveBeenCalledWith('VIVI10');
      rerender(<VoucherTicket voucher={WELCOME} locale="vi" dict={dict} placement="cart" name="v" picked onPick={onPick} />);
      expect(screen.getByRole('radio')).toBeChecked();
    });

    it('greys a voucher that is not usable: disabled radio, and "Điều kiện" still opens', async () => {
      const dict = getDictionary('vi').voucherTicket;
      const onPick = vi.fn();
      render(<VoucherTicket voucher={{ ...WELCOME, usable: false, missing: 5_000 }} locale="vi" dict={dict} placement="cart" name="v" onPick={onPick} />);
      expect(screen.getByRole('radio')).toBeDisabled();
      await userEvent.click(screen.getByRole('radio'));
      expect(onPick).not.toHaveBeenCalled();
      await userEvent.click(screen.getByRole('button', { name: dict.conditions }));
      expect(await screen.findByRole('dialog')).toBeInTheDocument();
    });
  });

  describe('in the mobile pop-up', () => {
    it.each(locales)('writes the condition alone, "Hết hạn lúc {time} {date}" through the formatters, and a radio at the right, in %s', (locale) => {
      const dict = getDictionary(locale).voucherTicket;
      render(<VoucherTicket voucher={WELCOME} locale={locale} dict={dict} placement="popup" name="v" />);
      const second = screen.getByText(fill(dict.minSpend, { amount: formatPrice(300_000, 'VND', locale) }), { exact: false });
      expect(second).not.toHaveTextContent(fill(dict.code, { code: 'VIVI10' }));
      expect(screen.getByText(fill(dict.expiresAt, { time: formatTime(WELCOME.expiresAt, locale, 'Asia/Ho_Chi_Minh'), date: formatDate(WELCOME.expiresAt) }))).toBeInTheDocument();
      expect(screen.getByRole('radio', { name: WELCOME.title })).not.toBeChecked();
    });

    it('greys a voucher that is not usable and still opens "Điều kiện"', async () => {
      const dict = getDictionary('vi').voucherTicket;
      render(<VoucherTicket voucher={{ ...WELCOME, usable: false, missing: 5_000 }} locale="vi" dict={dict} placement="popup" name="v" />);
      expect(screen.getByRole('radio')).toBeDisabled();
      await userEvent.click(screen.getByRole('button', { name: dict.conditions }));
      expect(await screen.findByRole('dialog')).toBeInTheDocument();
    });
  });

  it('shows no radio in the welcome step', () => {
    render(<VoucherTicket voucher={WELCOME} locale="vi" dict={getDictionary('vi').voucherTicket} />);
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });
});
