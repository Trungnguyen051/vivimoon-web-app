import { expect, waitFor } from 'storybook/test';

/**
 * Lets a clip start, then holds it on its first frame, so its shot is always the same.
 * The wait between the pause and the rewind is real time: Chrome drops a redraw of its video bar that follows the last one
 * too closely, and the bar then keeps a white stub of the played part for good (CI, 21 Dec).
 */
export async function holdFirstFrame(video: HTMLVideoElement) {
  await waitFor(() => expect(video.currentTime).toBeGreaterThan(0), { timeout: 4000 });
  video.pause();
  await new Promise((resolve) => setTimeout(resolve, 250));
  video.currentTime = 0;
  await waitFor(() => expect(video.seeking).toBe(false));
}

/**
 * The same shot for a part that shows a paused video another way: the video goes on playing, at no speed, on its first frame.
 * Only for a video without the browser's own control bar.
 */
export async function playOnFirstFrame(video: HTMLVideoElement) {
  await waitFor(() => expect(video.currentTime).toBeGreaterThan(0), { timeout: 4000 });
  video.playbackRate = 0;
  video.currentTime = 0;
  await waitFor(() => expect(video.seeking).toBe(false));
}
