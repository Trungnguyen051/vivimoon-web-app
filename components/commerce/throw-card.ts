import { duration, token } from '@/lib/utils/motion-token';

/**
 * The movement of the React Bits Stack (#574): a copy of `card` flies out to the right past its pile, then tucks in behind it,
 * while `card` itself, about to show the next question, comes forward from the place of the back card the answer takes away. The
 * copy fades as it tucks in, because the pile gets one card smaller per answer. Call it before the question changes; the pile is
 * `card`'s parent: a stacking context, its back cards first.
 *
 * Returns whether anything moves: not under reduced motion, nor in a browser without `Element.animate()` or `linear()` easings.
 */
export function throwCard(card: HTMLElement): boolean {
  // JS-driven motion is beyond the global CSS rule, so the throw asks for itself.
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || typeof card.animate !== 'function' || !CSS.supports('animation-timing-function', 'linear(0, 1)')) return false;

  const { offsetWidth: width, offsetHeight: height } = card;
  const copy = card.cloneNode(true) as HTMLElement;
  for (const named of copy.querySelectorAll('[id]')) named.removeAttribute('id');
  copy.dataset.thrown = '';
  copy.ariaHidden = 'true';
  copy.setAttribute('inert', '');
  Object.assign(copy.style, { position: 'absolute', top: '0', left: '0', zIndex: '1', width: `${width}px`, height: `${height}px` });
  const pile = card.parentElement!;
  pile.append(copy);

  // The component's own way out of a fan, (1, -0.3), and its distance: clear of the card, and a little more.
  const [x, y] = [1 / Math.hypot(1, 0.3), -0.3 / Math.hypot(1, 0.3)];
  const travel = Math.min(width / x, height / -y) * 1.12 + 40;
  const out = `${x * travel}px ${y * travel}px`;
  const next = pile.firstElementChild!;
  const rotate = next === card ? 'none' : getComputedStyle(next).rotate;

  const fling = duration('fling');
  copy.animate({ translate: ['0 0', out] }, { duration: fling, easing: token('--ease-fling') });
  copy.animate(
    [{ translate: out, rotate: 'none', opacity: 1, zIndex: -1 }, { translate: '0 0', rotate, opacity: 0, zIndex: -1 }],
    { delay: fling, duration: duration('tuck'), easing: token('--ease-tuck'), fill: 'forwards' },
  ).finished.then(() => copy.remove(), () => copy.remove());
  card.animate({ rotate: [rotate, 'none'] }, { duration: duration('place'), easing: token('--ease-place') });
  return true;
}
