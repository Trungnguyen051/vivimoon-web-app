import type { Dictionary } from '@/lib/i18n/dictionaries';

/**
 * A shipping option id by the name checkout gave it (`shipping.options`), in the shopper's language; an id the dictionary doesn't know shows as-is.
 * shortcut: the words are the dictionary's copy of checkout's, held equal to the mock by a test; have the order carry the name once the backend words its options.
 */
export function shippingMethodName(id: string, dict: Dictionary): string {
  const names: Record<string, string> = dict.orderDetail.shippingMethods;
  return Object.hasOwn(names, id) ? names[id] : id;
}
