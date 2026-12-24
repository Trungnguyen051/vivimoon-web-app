'use client';
import { useState } from 'react';

/**
 * The classes of the fast fade with which the cart's and the checkout's content takes the place of their skeleton (#594). Content that is
 * there from the start, as after a tap or Back, gets none. A transition, so the one reduced-motion rule keeps it.
 */
export function useHandover(isWaiting: boolean): string | undefined {
  const [hasWaited] = useState(isWaiting);
  return hasWaited ? "transition-opacity duration-fast ease-out starting:opacity-0" : undefined;
}
