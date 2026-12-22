import { describe, it, expect } from 'vitest';
import { ORDER_STATUSES } from './statuses';
import { DISPLAY_STATUS, ORDER_TABS, orderInTab, parseOrderPage, parseOrderTab } from './display-status';

describe('display statuses', () => {
  it('places every order status on one display status', () => {
    expect(Object.keys(DISPLAY_STATUS).sort()).toEqual([...ORDER_STATUSES].sort());
  });

  it('groups the eight statuses as the frames do (spec #425)', () => {
    expect(DISPLAY_STATUS).toEqual({
      placed: 'pending', confirmed: 'packing', packed: 'packing', shipped: 'shipping',
      out_for_delivery: 'shipping', delivered: 'delivered', cancelled: 'cancelled', returned: 'returned',
    });
  });

  it.each(ORDER_STATUSES)('lists a %s order under "all" and under its own tab only', (status) => {
    const tabs = ORDER_TABS.filter((tab) => orderInTab(status, tab));
    // A returned order has no tab of its own: "all" alone.
    expect(tabs).toEqual(status === 'returned' ? ['all'] : ['all', DISPLAY_STATUS[status]]);
  });

  it('draws the six tabs of the frames in order', () => {
    expect(ORDER_TABS).toEqual(['all', 'pending', 'packing', 'shipping', 'delivered', 'cancelled']);
  });
});

describe('the address', () => {
  it.each(ORDER_TABS)('reads ?status=%s as that tab', (tab) => expect(parseOrderTab(tab)).toBe(tab));
  it.each([undefined, '', 'returned', 'PENDING', 'nope'])('reads ?status=%s as "all"', (raw) => expect(parseOrderTab(raw)).toBe('all'));
  it.each([['1', 1], ['2', 2], ['40', 40]])('reads ?page=%s as %i', (raw, page) => expect(parseOrderPage(raw)).toBe(page));
  it.each([undefined, '', '0', '-1', '1.5', 'abc', '1e3x', ' '])('reads ?page=%s as 1', (raw) => expect(parseOrderPage(raw)).toBe(1));
});
