import { afterEach, beforeEach, expect } from 'vitest';
import { page } from 'vitest/browser';

/**
 * Every story is a screenshot test (#269). The first baseline of a component is compared
 * by eye with its Figma frame and approved by the owner before it is committed; after that,
 * any change in how the story renders fails here until the baseline is deliberately updated.
 *
 * Shots are taken at the desktop frame width (1440). The frame is then grown to the story's
 * full height, because an element screenshot is clipped to the frame it renders in.
 */
const DESKTOP = 1440;

// The config starts the frame at 1440×900, but the resize below outlives its test; reset it.
beforeEach(async () => {
  await page.viewport(DESKTOP, 900);
});

afterEach(async () => {
  await document.fonts.ready;
  await page.viewport(DESKTOP, Math.ceil(document.body.scrollHeight));
  await expect.element(page.elementLocator(document.body)).toMatchScreenshot();
});
