/**
 * The browser's own storage, made safe to call: it never throws. What the browser does not take is kept in memory until a
 * reload and read first, so an older saved value never comes back over it. That is every write when storage is blocked
 * (reading `localStorage` throws, or gives null in some Android in-app browsers, #494), and a write that fails when it is
 * full (#508). The server has no storage; nothing writes there.
 */
export function storageOrMemory(browser: () => Storage | null): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  let storage: Storage | null = null;
  try {
    storage = browser();
  } catch {
    // Blocked: everything stays in memory.
  }
  /** What the browser did not take; null is a removal. */
  const unsaved = new Map<string, string | null>();
  const write = (key: string, value: string | null) => {
    unsaved.set(key, value);
    if (!storage) return;
    try {
      if (value === null) storage.removeItem(key);
      else storage.setItem(key, value);
      unsaved.delete(key);
    } catch {
      // Full: the value stays in memory, and the next write tries the browser again.
    }
  };
  return {
    getItem: (key) => {
      const kept = unsaved.get(key);
      if (kept !== undefined) return kept;
      try {
        return storage?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    setItem: write,
    removeItem: (key) => write(key, null),
  };
}

/** What stays on the device: the cart, a guest's Default Rx, the recent lists. */
export const deviceStorage = storageOrMemory(() => localStorage);

/** What lasts the visit: the orders just placed, from checkout to their success pages (`lib/checkout/saved-orders.ts`), and the session flags. */
export const visitStorage = storageOrMemory(() => sessionStorage);
