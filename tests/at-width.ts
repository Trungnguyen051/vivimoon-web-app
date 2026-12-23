import { vi } from 'vitest';
import { LG_UP } from '@/lib/utils/breakpoints';

/**
 * jsdom's matchMedia matches nothing; this sets which side of the kit's `lg` the window is on, and matches no other query (no reduced motion).
 * Returns a function that turns the open page to the other side, as a rotated screen does.
 */
export function atWidth(desktop: boolean) {
  let wide = desktop;
  const listeners = new Set<() => void>();
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
    get matches() { return wide && query === LG_UP; },
    media: query,
    addEventListener: (_: string, listener: () => void) => { if (query === LG_UP) listeners.add(listener); },
    removeEventListener: (_: string, listener: () => void) => { listeners.delete(listener); },
  }) as unknown as MediaQueryList);
  return () => {
    wide = !wide;
    listeners.forEach((listener) => listener());
  };
}
