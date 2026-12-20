/**
 * Recently Viewed (spec #384): the lenses this device opened, as product ids, newest first, each
 * once. It lives on the device only, so a guest and a member see the same list, and it outlives
 * sign-in and sign-out.
 */
export const RECENTLY_VIEWED_KEY = 'vivimoon:recently-viewed';
export const RECENTLY_VIEWED_MAX = 8;

export function readRecentlyViewed(): string[] {
  try {
    // Device storage is untrusted: anything that is not a list of strings reads as empty.
    const parsed: unknown = JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) ?? '[]');
    return Array.isArray(parsed) && parsed.every((id) => typeof id === 'string') ? parsed.slice(0, RECENTLY_VIEWED_MAX) : [];
  } catch {
    return [];
  }
}

/** Puts a product at the front, dropping its older entry and anything past the cap. */
export function recordViewed(productId: string): void {
  const ids = [productId, ...readRecentlyViewed().filter((id) => id !== productId)].slice(0, RECENTLY_VIEWED_MAX);
  try {
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(ids));
  } catch {
    // Storage blocked (private mode): the page still works, the lens just is not remembered.
  }
}
