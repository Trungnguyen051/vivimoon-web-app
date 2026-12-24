import { afterEach, expect, inject } from 'vitest';
import { page } from 'vitest/browser';
import { FRAME_HEIGHT, FRAME_WIDTHS, isFrame } from './viewports';

/**
 * Every story is a screenshot test (#269), in CI only: the baselines are shot on CI's Linux runners and compared there
 * (vitest.config.mts, `matchPictures`). The first baseline of a component is compared
 * by eye with its Figma frame and approved by the owner before it is committed; after that,
 * any change in how the story renders fails here until the baseline is deliberately updated.
 *
 * Shots are taken at the width of the viewport the story selects (`globals.viewport`, from
 * ./viewports.ts; e.g. mobile 375 for a Mobile story, so the `lg:` Desktop looks stay off),
 * or at desktop when it selects none. The frame is then grown to the story's full height,
 * because an element screenshot is clipped to the frame it renders in.
 *
 * Nothing is read or shot until the story has drawn and its height has stopped moving (#286):
 * Storybook resizes the frame to its own default while running the story, and a shot taken
 * straight after that came out blank, at the wrong width, or a pixel short.
 */
declare module 'vitest' {
  interface ProvidedContext {
    matchPictures: boolean;
  }
}

// No transitions: Chrome keeps text it first drew while a pop-up scaled open, half a pixel off, after the scale ends, so the shot
// depended on the machine's speed. Not `reducedMotion`: the app's rule for it still fades, and a story checking visibility meets the fade.
const still = document.createElement('style');
still.textContent = '*, *::before, *::after { transition: none !important; }';
document.head.append(still);

// Wall clock, not a frame count: a machine busy with other suites drops frames, and 120 of them ran out exactly then (#340).
const BUDGET_MS = 5000;

/** The story's full height: the document's, since the body alone stops at the frame when the page scrolls. */
const pageHeight = () => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

/** Resolves once `ready()` holds, checking every frame; fails loudly rather than shoot a blank. */
async function until(ready: () => boolean, what: string) {
  const deadline = performance.now() + BUDGET_MS;
  while (!ready()) {
    if (performance.now() > deadline) throw new Error(`Screenshot setup: ${what} never happened`);
    await nextFrame();
  }
}

/**
 * The story has painted something: the page holds visible text, an image-like element or a skeleton (a loading screen is nothing else).
 * Checked on the whole page, not the story's wrapper, because pop-ups portal out of it.
 */
function storyDrawn() {
  return [...document.body.querySelectorAll('*')].some((el) => {
    const box = el.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return false;
    return el.matches('img, svg, input, button, [data-slot="skeleton"]') || [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
  });
}

/**
 * Resizes the frame, then waits until it really has the new size and the page height reads
 * the same on two frames in a row. `page.viewport` can resolve before the frame has resized,
 * and two identical reads of the old layout would otherwise pass for settled.
 */
async function resizeAndSettle(width: number, height: number) {
  await page.viewport(width, height);
  let last = -1;
  await until(() => {
    if (window.innerWidth !== width || window.innerHeight !== height) return false;
    const now = pageHeight();
    const settled = now === last;
    last = now;
    return settled;
  }, `the frame settling at ${width}×${height} (it is ${window.innerWidth}×${window.innerHeight})`);
}

/**
 * Every picture in the frame decoded, an eager one loaded first. Chrome paints a large picture whose
 * decode has not landed with a rougher scaling for a frame; under a busy suite the shot caught
 * Products Home's 2881px hero that way. Hidden pictures are skipped, as are lazy ones not yet loaded:
 * one clipped in a carousel's overflow never loads, so its decode would never end.
 * shortcut: a lazy picture still loading when the shot starts is not awaited; upgrade if one flakes.
 */
async function picturesDecoded() {
  const inFrame = (img: HTMLImageElement) => {
    const box = img.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && box.right > 0 && box.bottom > 0 && box.left < window.innerWidth && box.top < window.innerHeight;
  };
  const loaded = [...document.images].filter((img) => img.src && inFrame(img) && (img.complete || img.loading !== 'lazy'));
  const decoded = Promise.all(loaded.map((img) => img.decode().catch(() => undefined)));
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise((_, fail) => { timer = setTimeout(() => fail(new Error('Screenshot setup: the pictures decoding never happened')), BUDGET_MS); });
  await Promise.race([decoded, late]).finally(() => clearTimeout(timer));
}

afterEach(async ({ task }) => {
  // The preview's decorator writes the selected viewport; a story named for a frame must select it (#336).
  const frame = document.querySelector('[data-viewport]')?.getAttribute('data-viewport');
  const named = Object.keys(FRAME_WIDTHS).find((name) => new RegExp(`\\b${name}\\b`, 'i').test(task.name));
  if (named) expect(frame, `"${task.name}" selects the ${named} viewport`).toBe(named);
  if (frame) expect(isFrame(frame), `"${task.name}" selects "${frame}", which .storybook/viewports.ts does not define`).toBe(true);
  const width = FRAME_WIDTHS[isFrame(frame) ? frame : 'desktop'];

  await document.fonts.ready;
  await until(storyDrawn, 'the story drawing');
  // Reflow at the story's width first; only then is its height the one to grow the frame to.
  await resizeAndSettle(width, FRAME_HEIGHT);
  await resizeAndSettle(width, Math.ceil(pageHeight()));
  // After the last resize: a `sizes` picture may pick a new source at the final width.
  await picturesDecoded();
  // Content wider than a phone shows as horizontal overflow (chips running off the screen, #384).
  if (width < 1024) expect(document.documentElement.scrollWidth, `"${task.name}" overflows a ${width}px screen sideways`).toBeLessThanOrEqual(window.innerWidth);
  if (inject('matchPictures')) await expect.element(page.elementLocator(document.body)).toMatchScreenshot();
});
