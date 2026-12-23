import { visitStorage } from '@/lib/utils/browser-storage';

const KEY = 'vivimoon:order-opened-from-list';
const ENTRY = 'ordersListBack';

/**
 * The order list calls this when a link to an order is followed with a plain click: the detail it opens can go Back to the list the
 * shopper came from, with its tab, page and scroll as the browser keeps them (spec #425). `detailHref` is the detail's own path.
 * A modified click (a new tab) does not leave the list, so it is not marked.
 */
export function markOpenedFromList(detailHref: string): void {
  try { visitStorage.setItem(KEY, detailHref); } catch { /* storage full: the detail's link then goes to the list's address */ }
}

/** Whether a click is the plain left click that navigates this tab. */
export const isPlainClick = (e: { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }) =>
  e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/**
 * Called by the detail once it is on screen: whether its history entry was opened from the order list. The list's mark is spent here and
 * written onto the entry itself (`history.state`), so a reload of the detail still goes Back, while the same address opened later by
 * another way (a pasted address, a link elsewhere) is a new entry with no mark.
 *
 * shortcut: the entry's state is the router's to rewrite; if it drops the mark the back link falls back to the list's own address.
 */
export function openedFromList(detailHref: string): boolean {
  try {
    if (history.state?.[ENTRY]) return true;
    if (visitStorage.getItem(KEY) !== detailHref) return false;
    visitStorage.removeItem(KEY);
    history.replaceState({ ...history.state, [ENTRY]: true }, '');
    return true;
  } catch {
    return false;
  }
}
