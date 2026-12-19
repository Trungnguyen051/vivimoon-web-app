import type { LoyaltyEntry } from '@/lib/api/schemas/loyalty';

/**
 * Seeded loyalty history (M3.6, issue #10), keyed by userId — points are what
 * the matching seed orders in content/mock/orders.ts earn at 1 point per
 * 10.000₫ paid (#204), so the demo balance is consistent with a shopper's
 * actual order history.
 */
export const loyaltyHistory: Record<string, LoyaltyEntry[]> = {
  'u-001': [
    { id: 'loy-seed-1', points: 15, description: 'Order VVM-SEED0001', orderId: 'order-seed-1', createdAt: '2026-08-20T03:15:00.000Z' },
    { id: 'loy-seed-2', points: 25, description: 'Order VVM-SEED0002', orderId: 'order-seed-2', createdAt: '2026-08-15T07:40:00.000Z' },
  ],
  'u-002': [
    { id: 'loy-seed-3', points: 28, description: 'Order VVM-SEED0006', orderId: 'order-seed-6', createdAt: '2026-08-18T05:20:00.000Z' },
  ],
};

/**
 * Seeded total spend, keyed by userId, so the mock draws each Account Menu frame (Figma
 * 1290:27277, 1290:27831): Mai is Vilenser with 2.850.000₫ to go, Linh is on the top tier.
 * An account not listed, such as a new one, starts at 0₫ and draws the Thường frame.
 */
export const memberSpend: Record<string, number> = {
  'u-001': 2_150_000,
  'u-002': 12_000_000,
};
