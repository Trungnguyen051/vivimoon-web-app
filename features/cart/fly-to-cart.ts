'use client';
import { create } from 'zustand';
import { selectCartCount, useCartStore } from './cart-store';

/**
 * The cart's handles, rendered as `data-handle` on the header's one cart icon and its badge.
 * The flight aims at the icon and bumps the badge (spec #326); find them with `[data-handle="…"]`.
 */
export const CART_ICON_HANDLE = 'cart-icon';
export const CART_BADGE_HANDLE = 'cart-badge';

/**
 * The number the header's badge shows while a picture is in the air, or `null` when it shows the
 * cart's own count. Only `flyToCart` sets it.
 */
export const useCartBadgeHold = create<{ held: number | null }>(() => ({ held: null }));

/** A motion token's value, read from the theme (#310), so this file holds no timing of its own. */
const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
/** A duration token in milliseconds: the built CSS may write it in seconds (`600ms` ships as `.6s`). */
const duration = (name: string) => {
  const value = token(`--transition-duration-${name}`);
  return parseFloat(value) * (value.endsWith('ms') ? 1 : 1000);
};

let flights = 0;
/** What waits for the badge to show its new number: settled when the last flight in the air lands. */
const released: (() => void)[] = [];

/**
 * "Thêm vào giỏ"'s flight (spec #384): a copy of `from` flies along an arc to the header's cart
 * icon while shrinking, in the `fly-to-cart` duration with the ease-out easing, then the badge
 * bumps in the `base` duration.
 *
 * The owner's ruling of 20 Dec replaces the spec's timing: `add` runs at the tap in every case,
 * so no add is lost when the tab closes mid-flight. What waits for the landing is only what the
 * badge shows, its number (held through `useCartBadgeHold`) and its bump: this is the one place
 * that delay lives. When nothing can fly (no picture, reduced motion, no cart icon in the
 * document, a browser without `Element.animate()`) the badge shows its new number at once and
 * nothing moves.
 *
 * It settles when the badge shows the new number (when the last flight in the air lands, or at once
 * when nothing flies), so what waits on the badge, the buy box's toast (#390, #536), waits on this
 * and on nothing else.
 */
export function flyToCart(from: Element | null, add: () => void): Promise<void> {
  const icon = document.querySelector(`[data-handle="${CART_ICON_HANDLE}"]`);
  // JS-driven motion is beyond the global CSS rule, so the flight asks for itself.
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!from || !icon || typeof from.animate !== 'function' || still) {
    add();
    return Promise.resolve();
  }

  const start = from.getBoundingClientRect();
  const end = icon.getBoundingClientRect();
  if (flights++ === 0) useCartBadgeHold.setState({ held: selectCartCount(useCartStore.getState()) });
  add();
  const shown = new Promise<void>((resolve) => released.push(resolve));

  // Two layers make the arc: the outer one rises with ease-in-out while the copy inside moves
  // across and shrinks with ease-out, so it leaves sideways and lands from above.
  const rise = document.createElement('div');
  rise.className = 'pointer-events-none fixed z-50';
  Object.assign(rise.style, { left: `${start.left}px`, top: `${start.top}px`, width: `${start.width}px`, height: `${start.height}px` });
  const copy = from.cloneNode(true) as HTMLElement;
  copy.removeAttribute('id');
  copy.setAttribute('aria-hidden', 'true');
  copy.className = 'size-full rounded-full object-cover';
  copy.removeAttribute('style');
  rise.append(copy);
  document.body.append(rise);

  const flight = duration('fly-to-cart');
  const dx = end.left + end.width / 2 - (start.left + start.width / 2);
  const dy = end.top + end.height / 2 - (start.top + start.height / 2);
  const shrink = end.width / start.width;
  rise.animate([{ translate: '0 0' }, { translate: `0 ${dy}px` }], { duration: flight, easing: token('--ease-in-out'), fill: 'forwards' });
  const across = copy.animate(
    [{ translate: '0 0', scale: '1' }, { translate: `${dx}px 0`, scale: `${shrink}` }],
    { duration: flight, easing: token('--ease-out'), fill: 'forwards' },
  );

  const landed = () => {
    rise.remove();
    if (--flights === 0) {
      useCartBadgeHold.setState({ held: null });
      for (const resolve of released.splice(0)) resolve();
    }
    document.querySelector(`[data-handle="${CART_BADGE_HANDLE}"]`)?.animate(
      [{ scale: '1' }, { scale: '1.3' }, { scale: '1' }],
      { duration: duration('base'), easing: token('--ease-out') },
    );
  };
  across.finished.then(landed, landed);
  return shown;
}
