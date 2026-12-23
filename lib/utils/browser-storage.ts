/**
 * The browser's own storage, or, when the browser blocks it (reading `localStorage` then throws, or gives null in some
 * Android in-app browsers, #494), a stand-in in memory: it lasts until a reload. The server has no storage either and
 * gets the stand-in; nothing writes there.
 */
export function storageOrMemory(browser: () => Storage | null): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  try {
    const storage = browser();
    if (storage) return storage;
  } catch {
    // Blocked: the stand-in below.
  }
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
}

/** What stays on the device: the cart, a guest's Default Rx, the recent lists. */
export const deviceStorage = storageOrMemory(() => localStorage);

/** What lasts the visit: the order just placed, from checkout to its success page (`vivimoon-last-order`), and the session flags. */
export const visitStorage = storageOrMemory(() => sessionStorage);
