/**
 * The browser's own storage, or, when the browser blocks it (reading `localStorage` then throws, #494), a stand-in in
 * memory: it lasts until a reload. The server has no storage either and gets the stand-in; nothing writes there.
 */
export function storageOrMemory(browser: () => Storage): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  try {
    return browser();
  } catch {
    const items = new Map<string, string>();
    return {
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, value) => void items.set(key, value),
      removeItem: (key) => void items.delete(key),
    };
  }
}

/** Holds the order just placed, from checkout to its success page (`vivimoon-last-order`). */
export const orderSnapshotStorage = storageOrMemory(() => sessionStorage);
