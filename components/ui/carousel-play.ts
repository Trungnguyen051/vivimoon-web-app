import { expect, waitFor } from 'storybook/test';

/** Waits until a carousel sent back to its first slide has stopped there. It glides for about a second, and a picture taken before differs from run to run. */
export const restsAtStart = (canvas: { getAllByRole: (role: 'group') => HTMLElement[] }) =>
  waitFor(() => expect(canvas.getAllByRole('group')[0].parentElement!.style.transform).toBe('translate3d(0px, 0px, 0px)'), { timeout: 5000 });
