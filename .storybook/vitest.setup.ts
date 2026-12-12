import { afterEach, beforeEach, expect } from 'vitest';
import { page } from 'vitest/browser';

/**
 * Every story is a screenshot test (#269). The first baseline of a component is compared
 * by eye with its Figma frame and approved by the owner before it is committed; after that,
 * any change in how the story renders fails here until the baseline is deliberately updated.
 *
 * Shots are taken at the desktop frame width (1440) unless the story asks for another by
 * rendering a `data-screenshot-width` element (e.g. 375 for a Mobile story, so the `lg:`
 * Desktop looks stay off). The frame is then grown to the story's full height, because an
 * element screenshot is clipped to the frame it renders in.
 */
const DESKTOP = 1440;

/** Resize the frame and let the layout settle before anything is measured or shot. */
async function resize(width: number, height: number) {
  await page.viewport(width, height);
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

// The config starts the frame at 1440×900, but the resize below outlives its test; reset it.
beforeEach(async () => {
  await resize(DESKTOP, 900);
});

afterEach(async () => {
  await document.fonts.ready;
  const width = Number(document.querySelector('[data-screenshot-width]')?.getAttribute('data-screenshot-width')) || DESKTOP;
  // Reflow at the story's width first; only then is its height the one to grow the frame to.
  await resize(width, 900);
  await resize(width, Math.ceil(document.body.scrollHeight));
  await expect.element(page.elementLocator(document.body)).toMatchScreenshot();
});
