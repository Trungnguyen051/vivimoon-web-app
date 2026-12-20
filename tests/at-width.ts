import { vi } from 'vitest';
import { LG_UP } from '@/lib/utils/breakpoints';

/** jsdom's matchMedia matches nothing; this sets which side of the kit's `lg` the window is on, and matches no other query (no reduced motion). */
export function atWidth(desktop: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({ matches: desktop && query === LG_UP, media: query, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList);
}
