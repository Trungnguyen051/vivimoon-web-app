import { delay, http } from 'msw';
import type { MswApi } from 'msw-storybook-addon/types';
import { expect, waitFor } from 'storybook/test';
import { useCartStore } from '@/features/cart/cart-store';

/** Nothing is answered, so the content stays as its first frame draws it. */
export const answersNothing = ({ msw }: { msw: MswApi }) => msw.use(http.all('*/api/*', () => delay('infinite')));

/**
 * The saved cart is read while the skeleton of the cart or the checkout is on screen: the page, its columns' grid and
 * each column stand where the skeleton had them, and as tall. The fade itself does not show here: `.storybook/vitest.setup.ts` stops transitions. The skeleton is put back for the picture.
 */
export async function handsOver({ canvasElement }: { canvasElement: HTMLElement }) {
  const page = () => canvasElement.querySelector('[class*="lg:grid-cols-"]')!.parentElement!;
  /** Left, top, width and height of the page, its columns' grid and each column. */
  const boxes = () => {
    const grid = page().querySelector('[class*="lg:grid-cols-"]')!;
    return [page(), grid, ...grid.children].map((part) => {
      const { left, top, width, height } = part.getBoundingClientRect();
      return [left, top, width, height].map(Math.round).join(' ');
    });
  };
  const skeletons = () => canvasElement.querySelectorAll('[data-slot="skeleton"]').length;

  await expect(skeletons()).toBeGreaterThan(0);
  const skeleton = page();
  const before = boxes();

  useCartStore.setState({ hydrated: true });
  await waitFor(() => expect(skeletons()).toBe(0));
  await expect(skeleton.isConnected, 'the content stands on an element of its own, or it could not fade in').toBe(false);
  await expect(boxes()).toEqual(before);

  useCartStore.setState({ hydrated: false });
  await waitFor(() => expect(skeletons()).toBeGreaterThan(0));
}
