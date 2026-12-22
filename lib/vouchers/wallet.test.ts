import { describe, it, expect } from 'vitest';
import { locales } from '@/lib/i18n/config';
import { voucherStatusSchema } from '@/lib/api/schemas/cart';
import { WALLET_TABS, WALLET_TAB_OF, parseWalletTab, walletHref } from './wallet';

describe('the wallet tabs (ADR 0039)', () => {
  it.each(WALLET_TABS)('reads ?tab=%s as itself', (tab) => {
    expect(parseWalletTab(tab)).toBe(tab);
  });

  it.each([undefined, '', 'bogus', 'USED', 'used ', '__proto__', 'constructor'])('reads %j as "available"', (raw) => {
    expect(parseWalletTab(raw)).toBe('available');
  });

  it('puts every voucher status under exactly one tab, and every tab holds a status', () => {
    expect(Object.keys(WALLET_TAB_OF).sort()).toEqual([...voucherStatusSchema.options].sort());
    expect(new Set(Object.values(WALLET_TAB_OF))).toEqual(new Set(WALLET_TABS));
  });

  it.each(locales)('writes the address of each tab, leaving out the default one, in %s', (locale) => {
    expect(walletHref(locale)).toBe(`/${locale}/account/vouchers`);
    expect(walletHref(locale, 'available')).toBe(`/${locale}/account/vouchers`);
    for (const tab of WALLET_TABS.filter((t) => t !== 'available')) {
      expect(walletHref(locale, tab)).toBe(`/${locale}/account/vouchers?tab=${tab}`);
      expect(parseWalletTab(new URL(walletHref(locale, tab), 'http://localhost').searchParams.get('tab') ?? undefined)).toBe(tab);
    }
  });
});
