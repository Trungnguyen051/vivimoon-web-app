import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { formatPrice } from '@/lib/utils/format';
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

  it('has no "Điều kiện" unless the caller gives it something to open', async () => {
    const dict = getDictionary('vi').voucherTicket;
    const { rerender } = render(<VoucherTicket voucher={WELCOME} locale="vi" dict={dict} />);
    expect(screen.queryByRole('button', { name: dict.conditions })).not.toBeInTheDocument();

    const onShowConditions = vi.fn();
    rerender(<VoucherTicket voucher={WELCOME} locale="vi" dict={dict} onShowConditions={onShowConditions} />);
    const button = screen.getByRole('button', { name: dict.conditions });
    expect(button).toHaveAccessibleDescription(WELCOME.title);
    await userEvent.click(button);
    expect(onShowConditions).toHaveBeenCalledOnce();
  });
});
