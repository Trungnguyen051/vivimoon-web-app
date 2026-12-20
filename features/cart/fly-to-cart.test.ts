import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useCartStore } from './cart-store';
import { CART_BADGE_HANDLE, CART_ICON_HANDLE, flyToCart, useCartBadgeHold } from './fly-to-cart';

/**
 * The flight (spec #384, "After Thêm vào giỏ: the flight", with the owner's ruling of 20 Dec): the
 * line is added at the tap in every case; only what the badge shows waits for the flight to land.
 * jsdom runs no animation, so `Element.animate()` is a stub whose `finished` the test settles.
 */
const TOKENS = { '--transition-duration-fly-to-cart': '600ms', '--transition-duration-base': '250ms', '--ease-out': 'cubic-bezier(.22,1,.36,1)', '--ease-in-out': 'cubic-bezier(.4,0,.2,1)' };

let land: () => void;
let animate: ReturnType<typeof vi.fn>;
let reduced: boolean;

function header() {
  document.body.innerHTML = `<a data-handle="${CART_ICON_HANDLE}"><span data-handle="${CART_BADGE_HANDLE}">1</span></a><img id="picture" src="/a.jpg" />`;
}
const picture = () => document.getElementById('picture')!;

beforeEach(() => {
  for (const [name, value] of Object.entries(TOKENS)) document.documentElement.style.setProperty(name, value);
  header();
  reduced = false;
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({ matches: reduced && query === '(prefers-reduced-motion: reduce)', media: query }) as MediaQueryList);
  const finished = new Promise<void>((resolve) => { land = resolve; });
  animate = vi.fn(() => ({ finished }));
  Element.prototype.animate = animate as unknown as Element['animate'];
  useCartBadgeHold.setState({ held: null });
  useCartStore.setState({ lines: [], hydrated: true });
});

afterEach(async () => {
  // Land what a test left in the air: the flight count is module state, and the next test starts from none.
  land();
  await new Promise((r) => setTimeout(r));
  delete (Element.prototype as Partial<Element>).animate;
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('flyToCart', () => {
  it('adds the line at the tap, holds the badge on its number until the picture lands, then bumps it', async () => {
    const add = vi.fn();
    flyToCart(picture(), add);

    expect(add).toHaveBeenCalledTimes(1);
    // The count from before the add, the cart being empty here.
    expect(useCartBadgeHold.getState().held).toBe(0);
    // A copy flies, inside a layer that rises: across and shrinking with ease-out, rising with ease-in-out (the arc).
    const [rise, copy] = animate.mock.contexts as HTMLElement[];
    expect(copy).not.toBe(picture());
    expect(copy.getAttribute('src')).toBe('/a.jpg');
    expect(rise).toContainElement(copy);
    expect(rise.isConnected).toBe(true);
    expect(animate.mock.calls[0][1]).toMatchObject({ duration: 600, easing: TOKENS['--ease-in-out'] });
    expect(animate.mock.calls[1][1]).toMatchObject({ duration: 600, easing: TOKENS['--ease-out'] });
    expect(animate.mock.calls[1][0].at(-1)).toHaveProperty('scale');

    land();
    await vi.waitFor(() => expect(useCartBadgeHold.getState().held).toBeNull());
    expect(rise.isConnected).toBe(false);
    const bump = animate.mock.calls.at(-1)!;
    expect(animate.mock.contexts.at(-1)).toBe(document.querySelector(`[data-handle="${CART_BADGE_HANDLE}"]`));
    expect(bump[1]).toMatchObject({ duration: 250, easing: TOKENS['--ease-out'] });
  });

  it.each([
    ['reduced motion', () => { reduced = true; }],
    ['no cart icon in the document', () => document.querySelector(`[data-handle="${CART_ICON_HANDLE}"]`)!.remove()],
    ['a browser without Element.animate()', () => { delete (Element.prototype as Partial<Element>).animate; }],
  ])('with %s, adds at once and moves nothing, the badge showing its new number', (_, arrange) => {
    arrange();
    const add = vi.fn();
    flyToCart(picture(), add);
    expect(add).toHaveBeenCalledTimes(1);
    expect(animate).not.toHaveBeenCalled();
    expect(useCartBadgeHold.getState().held).toBeNull();
  });

  // The built stylesheet minifies `600ms` to `.6s`; a real browser reads that (found by the browser measurement).
  it('reads a duration token written in seconds as the same time', () => {
    document.documentElement.style.setProperty('--transition-duration-fly-to-cart', '.6s');
    document.documentElement.style.setProperty('--transition-duration-base', '.25s');
    flyToCart(picture(), vi.fn());
    expect(animate.mock.calls[1][1]).toMatchObject({ duration: 600 });
  });

  it('settles what it returns when the badge shows the new number: at the landing, not at the tap (#390)', async () => {
    let shown = false;
    void flyToCart(picture(), vi.fn()).then(() => { shown = true; });
    await Promise.resolve();
    expect(shown).toBe(false);
    land();
    await vi.waitFor(() => expect(shown).toBe(true));
    expect(useCartBadgeHold.getState().held).toBeNull();
  });

  it('settles with two flights in the air only when the badge is released, at the last landing (#390)', async () => {
    let landSecond = () => {};
    const second = new Promise<void>((resolve) => { landSecond = resolve; });
    let shown = false;
    void flyToCart(picture(), vi.fn()).then(() => { shown = true; });
    animate.mockImplementation(() => ({ finished: second }));
    void flyToCart(picture(), vi.fn());
    land();
    await new Promise((r) => setTimeout(r));
    expect(useCartBadgeHold.getState().held).not.toBeNull();
    expect(shown).toBe(false);
    landSecond();
    await vi.waitFor(() => expect(shown).toBe(true));
    expect(useCartBadgeHold.getState().held).toBeNull();
  });

  it('settles what it returns at once when nothing flies (#390)', async () => {
    reduced = true;
    await expect(flyToCart(picture(), vi.fn())).resolves.toBeUndefined();
  });

  it('adds at once with no picture to fly from', () => {
    const add = vi.fn();
    flyToCart(null, add);
    expect(add).toHaveBeenCalledTimes(1);
    expect(animate).not.toHaveBeenCalled();
  });
});
