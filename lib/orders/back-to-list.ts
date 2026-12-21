const KEY = 'vivimoon:order-opened-from-list';

/**
 * The order list calls this when a link to an order is followed: the detail it opens can go Back to the list the shopper came from,
 * with its tab, page and scroll as the browser keeps them (spec #425). `detailHref` is the detail's own path.
 *
 * shortcut: one remembered order per tab, not cleared when the shopper leaves by another way; a detail reopened later by a link
 * elsewhere (a voucher, a notification) for the same order would still go Back. Upgrade when the history position is readable
 * everywhere (the Navigation API) and can say what the previous entry was.
 */
export function markOpenedFromList(detailHref: string): void {
  try { sessionStorage.setItem(KEY, detailHref); } catch { /* storage blocked: the detail's link then goes to the list's address */ }
}

/** Whether the detail at `detailHref` was opened from the order list. */
export function wasOpenedFromList(detailHref: string): boolean {
  try { return sessionStorage.getItem(KEY) === detailHref; } catch { return false; }
}
