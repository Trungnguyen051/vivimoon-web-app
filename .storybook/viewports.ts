/**
 * The Figma frame widths, stated once (#336). A story drawn for one of them selects it with
 * `globals: { viewport: { value: 'desktop' | 'mobile' } }`: Storybook opens the story at that
 * width, and the screenshot test (vitest.setup.ts) shoots it at that width.
 */
export const FRAME_WIDTHS = { desktop: 1440, mobile: 375 } as const;
export type Frame = keyof typeof FRAME_WIDTHS;

/** The height a shot starts at, before the frame grows to the story's full height. */
export const FRAME_HEIGHT = 900;

export const viewportOptions = Object.fromEntries(
  Object.entries(FRAME_WIDTHS).map(([frame, width]) => [
    frame,
    { name: `${frame === 'desktop' ? 'Desktop' : 'Mobile'} ${width}`, styles: { width: `${width}px`, height: `${FRAME_HEIGHT}px` }, type: frame },
  ]),
);
