import { vi } from 'vitest';

/** jsdom's matchMedia matches nothing; this sets which side of the kit's `lg` the window is on. */
export function atWidth(desktop: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({ matches: desktop, media: query, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList);
}
