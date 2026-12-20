import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { formatPrice } from '@/lib/utils/format';
import { cartVoucher, vouchers } from '@/content/mock/vouchers';
import type { Voucher } from '@/lib/api/schemas/cart';
import { VoucherPopup } from './voucher-popup';

const usable = vouchers.find((v) => v.code === 'NEW30')!;
const show = (list: Voucher[], locale: (typeof locales)[number]) => render(
  <VoucherPopup open onOpenChange={() => {}} vouchers={list} applied={undefined} error={undefined} onClearError={vi.fn()} guest={false}
    currency="VND" locale={locale} dict={getDictionary(locale)} onPick={vi.fn()} onSignIn={vi.fn()} />,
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
