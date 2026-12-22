import type { Locale } from '@/lib/i18n/config';
import type { VoucherStatus } from '@/lib/api/schemas/cart';

/** The Voucher Wallet's tabs in the drawn order, as `?tab=` writes them (ADR 0039). */
export const WALLET_TABS = ['available', 'used', 'expired'] as const;
export type WalletTab = (typeof WALLET_TABS)[number];

/** One value for every tab, keyed by the list above: the one place the keys of `WALLET_TABS` become a typed record. */
export const walletTabRecord = <T>(make: (tab: WalletTab) => T): Record<WalletTab, T> =>
  Object.fromEntries(WALLET_TABS.map((tab) => [tab, make(tab)])) as Record<WalletTab, T>;

/** The tab a wallet voucher's `status` lists it under: `active` is "Có thể dùng". */
export const WALLET_TAB_OF: Record<VoucherStatus, WalletTab> = { active: 'available', used: 'used', expired: 'expired' };

/** `?tab=`: a malformed or absent value reads as "available" (spec #425). */
export const parseWalletTab = (raw: string | undefined): WalletTab => WALLET_TABS.find((tab) => tab === raw) ?? 'available';

/** The wallet's address: the tab, left out when it is the default ("available"). */
export function walletHref(locale: Locale, tab: WalletTab = 'available'): string {
  return `/${locale}/account/vouchers${tab === 'available' ? '' : `?tab=${tab}`}`;
}

/** A day in milliseconds: the wallet's "days left" and the mock's dates count in it. */
export const DAY_MS = 86_400_000;
