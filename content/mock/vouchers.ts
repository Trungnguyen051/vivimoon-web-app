import type { Voucher } from '@/lib/api/schemas/cart';
import { DAY_MS } from '@/lib/vouchers/wallet';

/**
 * Mock vouchers (spec §6). `POST /api/cart/price` auto-selects the single
 * best-applicable one from this list — the shopper never enters a code in
 * M2. See lib/api/resources/pricing/mock.ts for the selection rule.
 *
 * `SUMMER10` and `SAVE15` are the two live, competing vouchers most fixture
 * carts should see. The rest exist to prove specific exclusion rules:
 * `USED5OFF` (status), `EXPIRED50` (status, belt-and-braces with a past
 * date), `STALE-ACTIVE60` (an `active` voucher backend hasn't swept past its
 * `expiresAt` yet — proves the date check fires independently of `status`),
 * `BIGSPEND` (minSpend), `FREESHIP` (a `shipping` voucher, which never has a
 * positive discount while `shipping` is `0`, pre-Task 8), and `MEMBER20`
 * (`memberOnly` — proves the guest→member merge re-prices under the new
 * session rather than replaying a cached guest quote).
 */
export const vouchers: Voucher[] = [
  // The wireframe's voucher (Figma 57:807). PROVISIONAL: "first order" is not modelled; open to every cart.
  {
    code: 'NEW30',
    title: 'Giảm 30K đơn đầu tiên',
    description: 'Giảm 30.000₫ cho đơn hàng đầu tiên của bạn. Áp dụng cho mọi sản phẩm, không cần giá trị đơn tối thiểu.',
    type: 'fixed',
    value: 30_000,
    expiresAt: '2099-10-30T00:00:00.000Z',
    status: 'active',
  },
  {
    code: 'SUMMER10',
    title: 'Giảm 10% đơn từ 250K',
    description: 'Giảm 10% cho đơn hàng từ 250.000₫. Mỗi đơn hàng chỉ dùng được một mã giảm giá.',
    type: 'percent',
    value: 10,
    minSpend: 250_000,
    expiresAt: '2099-01-01T00:00:00.000Z',
    status: 'active',
  },
  {
    code: 'SAVE15',
    title: 'Giảm 75K đơn từ 250K',
    description: 'Giảm 75.000₫ cho đơn hàng từ 250.000₫. Mỗi đơn hàng chỉ dùng được một mã giảm giá.',
    type: 'fixed',
    value: 75_000,
    minSpend: 250_000,
    expiresAt: '2099-01-01T00:00:00.000Z',
    status: 'active',
  },
  {
    code: 'BIGSPEND',
    title: 'Giảm 150K đơn từ 1 triệu',
    description: 'Giảm 150.000₫ cho đơn hàng từ 1.000.000₫. Mỗi đơn hàng chỉ dùng được một mã giảm giá.',
    type: 'fixed',
    value: 150_000,
    minSpend: 1_000_000,
    expiresAt: '2099-01-01T00:00:00.000Z',
    status: 'active',
  },
  {
    code: 'USED5OFF',
    title: '250.000₫ off (used)',
    description: 'Mã đã được sử dụng, không thể dùng lại.',
    type: 'fixed',
    value: 250_000,
    expiresAt: '2099-01-01T00:00:00.000Z',
    status: 'used',
  },
  {
    code: 'EXPIRED50',
    title: '90% off (expired)',
    description: 'Mã đã hết hạn sử dụng.',
    type: 'percent',
    value: 90,
    expiresAt: '2020-01-01T00:00:00.000Z',
    status: 'expired',
  },
  {
    code: 'STALE-ACTIVE60',
    title: '300.000₫ off (stale)',
    description: 'Mã đã hết hạn sử dụng.',
    type: 'fixed',
    value: 300_000,
    expiresAt: '2020-01-01T00:00:00.000Z',
    status: 'active',
  },
  {
    code: 'FREESHIP',
    title: 'Miễn phí vận chuyển',
    description: 'Miễn phí vận chuyển, không cần giá trị đơn tối thiểu. Áp dụng khi đã có địa chỉ giao hàng.',
    type: 'shipping',
    value: 50_000,
    expiresAt: '2099-01-01T00:00:00.000Z',
    status: 'active',
  },
  {
    code: 'MEMBER20',
    title: 'Giảm 100K cho thành viên',
    description: 'Giảm 100.000₫ cho đơn hàng từ 250.000₫. Chỉ dành cho thành viên đã đăng nhập.',
    type: 'fixed',
    value: 100_000,
    minSpend: 250_000,
    expiresAt: '2099-01-01T00:00:00.000Z',
    status: 'active',
    memberOnly: true,
  },
];

// The cart frames' voucher (1097:65807), priced by the pricing mock beside `vouchers`. It shares the code VIVI10 with the welcome voucher below (a fixed 50K in each new wallet), which the mock keeps apart by where each is read.
// shortcut: its "tối đa 10k" cap is not modelled, so it takes a flat 10%; upgrade when the schema has a maximum discount.
export const cartVoucher: Voucher = {
  code: 'VIVI10',
  title: 'Giảm 10%, tối đa 10k',
  description: 'Giảm 10% tối đa 10.000₫ cho đơn hàng từ 300.000₫. Mỗi đơn hàng chỉ dùng được một mã giảm giá.',
  type: 'percent',
  value: 10,
  minSpend: 300_000,
  expiresAt: '2099-12-19T00:00:00.000Z',
  status: 'active',
};

/**
 * The voucher a new account's wallet is given beside `FREESHIP` (the welcome frame, Figma
 * 1430:29436: "Giảm 50K cho đơn đầu tiên", "Đơn từ 300K · Mã VIVI10"). The mock stamps its
 * expiry when the wallet is issued. Not in `vouchers`, so existing accounts see what they saw.
 */
export const welcomeVoucher: Omit<Voucher, 'expiresAt'> = {
  code: 'VIVI10',
  title: 'Giảm 50K cho đơn đầu tiên',
  description: 'Giảm 50.000₫ cho đơn đầu tiên từ 300.000₫',
  type: 'fixed',
  value: 50_000,
  minSpend: 300_000,
  status: 'active',
};

/**
 * The codes a member can type into the wallet's box ("Lưu voucher") and keep, by code; every other code is unknown or expired
 * (`not_found`). `VIVI15` is the saved-code frame's (1296:30085, 1355:26833: "Giảm 15%, tối đa 40K", "Đơn từ 350K · Mã VIVI15"). The mock stamps the
 * expiry `SAVED_DAYS` after the save, so it never goes stale.
 */
export const saveableVouchers: Record<string, Omit<Voucher, 'expiresAt'>> = {
  VIVI15: {
    code: 'VIVI15', title: 'Giảm 15%, tối đa 40K', description: 'Giảm 15% tối đa 40.000₫ cho đơn hàng từ 350.000₫.',
    type: 'percent', value: 15, minSpend: 350_000, status: 'active',
  },
  THANKYOU20: {
    code: 'THANKYOU20', title: 'Giảm 20K cho mọi đơn', description: 'Giảm 20.000₫ cho đơn hàng từ 150.000₫.',
    type: 'fixed', value: 20_000, minSpend: 150_000, status: 'active',
  },
};
export const SAVED_DAYS = 30;

/**
 * The terms the wallet's pop-up lists, by voucher code, in the frames' words (Figma 1296:30529, 1355:27161): scope, minimum order,
 * the discount, who may use it, and the expiry. A voucher with no entry sends no `terms`, so the pop-up shows its description.
 */
export const walletTerms: Record<string, string[]> = {
  SUMMER10: [
    'Áp dụng cho tất cả lens và phụ kiện Vivimoon.',
    'Giá trị đơn tối thiểu 250.000₫ (tính sau giảm giá sản phẩm, trước phí vận chuyển).',
    'Giảm 10% / đơn.',
    'Mỗi tài khoản dùng 1 lần. Không áp dụng cùng voucher giảm giá khác (được dùng cùng voucher Freeship).',
  ],
  FREESHIP: ['Áp dụng cho mọi đơn hàng đã có địa chỉ giao hàng.', 'Dùng được cùng voucher giảm giá khác.'],
  VIVI10: ['Áp dụng cho đơn đầu tiên của tài khoản.', 'Giá trị đơn tối thiểu 300.000₫ (tính sau giảm giá sản phẩm, trước phí vận chuyển).', 'Giảm 50.000₫ / đơn.'],
};

/**
 * What only a seeded account's wallet holds beside `vouchers` (never priced by the cart): one voucher a couple of days from expiry
 * (the frames' "Còn 2 ngày"), one expired, and, when the account has a delivered order, one used on it. Stamped from the start of
 * today (UTC) when the wallet is read, so its dates never go stale and two reads in one day agree. The titles and amounts are the frames' ("Freeship tối đa 30K",
 * "Giảm 20%, tối đa 50K", "Giảm 30K cho đơn đầu tiên").
 */
export function walletExtras(now: number, deliveredOrder: { id: string; code: string } | undefined): Voucher[] {
  const today = Math.floor(now / DAY_MS) * DAY_MS;
  const iso = (ms: number) => new Date(ms).toISOString();
  return [
    {
      code: 'FREESHIP30', title: 'Freeship tối đa 30K', description: 'Miễn phí vận chuyển tối đa 30.000₫ cho đơn từ 300.000₫.',
      type: 'shipping', value: 30_000, minSpend: 300_000, expiresAt: iso(today + 2 * DAY_MS), status: 'active',
    },
    {
      code: 'VIVI20', title: 'Giảm 20%, tối đa 50K', description: 'Giảm 20% tối đa 50.000₫ cho đơn hàng từ 500.000₫.',
      type: 'percent', value: 20, minSpend: 500_000, expiresAt: iso(today - 20 * DAY_MS), status: 'expired',
    },
    ...(deliveredOrder
      ? [{
          code: 'NEWUSED30', title: 'Giảm 30K cho đơn đầu tiên', description: 'Giảm 30.000₫ cho đơn hàng đầu tiên từ 199.000₫.',
          type: 'fixed' as const, value: 30_000, minSpend: 199_000, expiresAt: iso(today + 60 * DAY_MS), status: 'used' as const,
          usedOn: { orderId: deliveredOrder.id, orderCode: deliveredOrder.code, usedAt: iso(today - 30 * DAY_MS) },
        }]
      : []),
  ];
}
