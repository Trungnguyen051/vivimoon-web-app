import { expectTypeOf, it } from 'vitest';
import type { AnalyticsEvent, Ga4Item } from './events';

type KeysOf<T> = T extends unknown ? keyof T : never;

// Checked by `npm run typecheck`. A new field stops here: none may hold a name, phone, email, address or lens power (#549).
it('an event says nothing about who the shopper is or what they see with', () => {
  expectTypeOf<KeysOf<AnalyticsEvent['params']>>().toEqualTypeOf<'item_list_id' | 'items' | 'currency' | 'value' | 'transaction_id'>();
  expectTypeOf<keyof Ga4Item>().toEqualTypeOf<'item_id' | 'item_name' | 'item_brand' | 'item_category' | 'price' | 'quantity'>();
});
