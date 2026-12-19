import { users, vouchers as voucherFixtures, welcomeVoucher } from '@/content/mock';
import type { Voucher } from '@/lib/api/schemas/cart';

/**
 * Status AND expiry are checked independently — a voucher can be flagged
 * `active` while its date has already passed (the backend hasn't swept it
 * yet — see `STALE-ACTIVE60` in content/mock/vouchers.ts). Same rule as
 * `voucherApplies` in lib/api/resources/pricing/mock.ts, but without its
 * `minSpend`/`memberOnly` cart-eligibility checks: "My Vouchers" (M3.5,
 * issue #9) is every currently-valid voucher a member could apply, not
 * which one would apply to a specific cart.
 */
function isCurrentlyValid(v: Voucher): boolean {
  return v.status === 'active' && Date.parse(v.expiresAt) > Date.now();
}

/** "HSD: 30 ngày kể từ hôm nay" on the welcome frame. */
const WELCOME_DAYS = 30;
const seededAccounts = new Set(users.map((u) => u.id));

// Each new account's wallet, keyed by userId, issued on its first read. Resets on every server restart.
let wallets = new Map<string, Voucher[]>();

/** Test helper — restores the fixture state between cases. */
export function resetMockVouchersState(): void {
  wallets = new Map();
}

function welcomeWallet(): Voucher[] {
  const expiresAt = new Date(Date.now() + WELCOME_DAYS * 86_400_000).toISOString();
  return [welcomeVoucher, ...voucherFixtures.filter((v) => v.code === 'FREESHIP')].map((v) => ({ ...v, expiresAt }));
}

export const mockVouchers = {
  /**
   * The member's own Voucher Wallet (ADR-0039). A seeded account keeps the list every member
   * saw before the wallet; any other account is new and holds the two welcome vouchers.
   * shortcut: pricing does not know `VIVI10`, so typing it in the cart is refused as unknown; the wallet's "Dùng" (Account pages spec) wires it.
   */
  async wallet(userId: string): Promise<Voucher[]> {
    if (seededAccounts.has(userId)) return voucherFixtures.filter(isCurrentlyValid);
    let wallet = wallets.get(userId);
    if (!wallet) wallets.set(userId, (wallet = welcomeWallet()));
    return wallet.filter(isCurrentlyValid);
  },
};

export type Vouchers = typeof mockVouchers;
