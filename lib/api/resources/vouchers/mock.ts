import { orders as orderFixtures, SAVED_DAYS, saveableVouchers, users, vouchers as voucherFixtures, walletExtras, walletTerms, welcomeVoucher } from '@/content/mock';
import type { Voucher, Wallet } from '@/lib/api/schemas/cart';
import { DAY_MS, WALLET_TAB_OF, walletTabRecord, type WalletTab } from '@/lib/vouchers/wallet';

/** "Close to expiry" (the design: "Còn ≤ 3 ngày"). The backend's rule; the page draws what `daysLeft` says. */
const CLOSE_TO_EXPIRY_DAYS = 3;

/**
 * A voucher's wallet state, from its flag and its date together: a voucher flagged `active` can already be past its date (the
 * backend has not swept it yet, see `STALE-ACTIVE60` in content/mock/vouchers.ts), and then it is listed as expired. Same date
 * rule as `voucherApplies` in lib/api/resources/pricing/mock.ts, without its cart checks: the wallet lists what a member holds,
 * not what would apply to a cart.
 */
function walletState(v: Voucher, now: number): Voucher['status'] {
  return v.status === 'active' && Date.parse(v.expiresAt) <= now ? 'expired' : v.status;
}

/** What a wallet voucher carries on top of the `Voucher`: its terms, and the days left when it is close to expiry. */
function withWalletFields(v: Voucher, now: number): Voucher {
  const daysLeft = Math.ceil((Date.parse(v.expiresAt) - now) / DAY_MS);
  const status = walletState(v, now);
  return {
    ...v,
    status,
    ...(walletTerms[v.code] && !v.terms ? { terms: walletTerms[v.code] } : {}),
    ...(status === 'active' && daysLeft <= CLOSE_TO_EXPIRY_DAYS ? { daysLeft: Math.max(1, daysLeft) } : {}),
  };
}

/** "HSD: 30 ngày kể từ hôm nay" on the welcome frame. */
const WELCOME_DAYS = 30;
const seededAccounts = new Set(users.map((u) => u.id));

// Each new account's wallet, keyed by userId, issued on its first read. Resets on every server restart.
let wallets = new Map<string, Voucher[]>();
// The codes a member saved, newest first, keyed by userId (a seeded account's wallet is built on every read, so they are kept apart).
let saved = new Map<string, Voucher[]>();

/** Thrown by `save` so the route can map it to an envelope (the address book's `AddressError` pattern). */
export class VoucherSaveError extends Error {
  constructor(message: string, readonly code: 'not_found' | 'conflict') {
    super(message);
    this.name = 'VoucherSaveError';
  }
}

/** Test helper — restores the fixture state between cases. */
export function resetMockVouchersState(): void {
  wallets = new Map();
  saved = new Map();
}

function welcomeWallet(): Voucher[] {
  const expiresAt = new Date(Date.now() + WELCOME_DAYS * DAY_MS).toISOString();
  return [welcomeVoucher, ...voucherFixtures.filter((v) => v.code === 'FREESHIP')].map((v) => ({ ...v, expiresAt }));
}

/** A seeded account keeps the list every member saw before the wallet, with the used, expired and close-to-expiry ones added. */
function seededWallet(userId: string, now: number): Voucher[] {
  const delivered = orderFixtures.find((o) => o.userId === userId && o.status === 'delivered');
  const current = voucherFixtures.filter((v) => v.status === 'active' && Date.parse(v.expiresAt) > now);
  return [...current, ...walletExtras(now, delivered)];
}

/** Every voucher the member holds in any tab, saved codes first, with the wallet fields. A seeded account keeps the list every member saw before the wallet; any other account is new and holds the two welcome vouchers. */
function listed(userId: string, now: number): Voucher[] {
  let held: Voucher[];
  if (seededAccounts.has(userId)) {
    held = seededWallet(userId, now);
  } else {
    let wallet = wallets.get(userId);
    if (!wallet) wallets.set(userId, (wallet = welcomeWallet()));
    held = wallet;
  }
  return [...(saved.get(userId) ?? []), ...held].map((v) => withWalletFields(v, now));
}

export const mockVouchers = {
  /**
   * The member's own Voucher Wallet (ADR-0039): the vouchers of one tab, in the order the mock holds them, and a count for every
   * tab.
   * shortcut: pricing does not know `VIVI10`, so typing it in the cart is refused as unknown; the wallet's "Dùng" sets the cart's picked code, which the pricing response then accepts or refuses.
   */
  async wallet(userId: string, tab: WalletTab = 'available'): Promise<Wallet> {
    const all = listed(userId, Date.now());
    return {
      vouchers: all.filter((v) => WALLET_TAB_OF[v.status] === tab),
      counts: walletTabRecord((t) => all.filter((v) => WALLET_TAB_OF[v.status] === t).length),
    };
  },

  /**
   * Saves a code the member typed (already trimmed and uppercased by the route's schema) and answers the wallet voucher, which then
   * leads "Có thể dùng". `conflict` for a code the wallet holds in any tab, `not_found` for one that is not saveable (unknown or expired).
   * shortcut: pricing does not know the saved codes either, so the cart refuses them as unknown until pricing reads the wallet.
   */
  async save(userId: string, code: string): Promise<Voucher> {
    const now = Date.now();
    if (listed(userId, now).some((v) => v.code === code)) throw new VoucherSaveError('Mã này đã có trong ví', 'conflict');
    const template = saveableVouchers[code];
    if (!template) throw new VoucherSaveError('Mã không tồn tại hoặc đã hết hạn', 'not_found');
    const voucher: Voucher = { ...template, expiresAt: new Date(now + SAVED_DAYS * DAY_MS).toISOString() };
    saved.set(userId, [voucher, ...(saved.get(userId) ?? [])]);
    return withWalletFields(voucher, now);
  },
};

export type Vouchers = typeof mockVouchers;
