import { vi } from 'vitest';
import { waitFor } from '@testing-library/react';
import { CART_ICON_HANDLE, useCartBadgeHold } from '@/features/cart/fly-to-cart';

/** What `startFlights` puts in place: the `animate` every flight calls, and `land`, which lands the pictures in the air. */
export const flight = { animate: vi.fn(), land: () => {} };

/** Call in `beforeEach`: jsdom has no `Element.animate()` and the test no header, so without this nothing flies. */
export function startFlights() {
  const finished = new Promise<void>((resolve) => { flight.land = resolve; });
  flight.animate = vi.fn(() => ({ finished }));
  Element.prototype.animate = flight.animate as unknown as Element['animate'];
  document.body.insertAdjacentHTML('beforeend', `<a data-handle="${CART_ICON_HANDLE}"></a>`);
}

/** Call in `afterEach`. It lands what is in the air: flights are counted across the page, so one left there would hold the next test's landing. */
export async function endFlights() {
  flight.land();
  await waitFor(() => { if (useCartBadgeHold.getState().held !== null) throw new Error('A picture is still in the air'); });
  delete (Element.prototype as Partial<Element>).animate;
  document.querySelector(`[data-handle="${CART_ICON_HANDLE}"]`)?.remove();
}
