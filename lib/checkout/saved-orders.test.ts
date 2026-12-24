import { beforeEach, expect, it } from 'vitest';
import { dropSavedOrder, savedOrders, saveOrder } from './saved-orders';

const codes = () => savedOrders().map((o) => o.orderId);
beforeEach(() => sessionStorage.clear());

it('keeps the one order a tab saved before the list, under a newer one, and drops each by its own code', () => {
  sessionStorage.setItem('vivimoon-last-order', JSON.stringify({ orderId: 'VVM-OLD', lines: [], isBuyNow: false }));
  expect(codes()).toEqual(['VVM-OLD']);
  saveOrder({ orderId: 'VVM-NEW', lines: [] });
  expect(codes()).toEqual(['VVM-NEW', 'VVM-OLD']);

  dropSavedOrder('VVM-NONE');
  dropSavedOrder('VVM-NEW');
  expect(codes()).toEqual(['VVM-OLD']);
  dropSavedOrder('VVM-OLD');
  expect(sessionStorage.getItem('vivimoon-last-order')).toBeNull();
});

it.each(['{', 'null', '7', '{}', '[null, 7, {"orderId": "VVM-A"}, {"orderId": 1, "lines": []}]'])('reads what the shopper broke as no order: %s', (text) => {
  sessionStorage.setItem('vivimoon-last-order', text);
  expect(codes()).toEqual([]);
});
