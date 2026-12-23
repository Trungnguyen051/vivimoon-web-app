import { expect, waitFor } from 'storybook/test';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * One finger on `target`, moved by `x` and `y` px in about `ms`, then lifted. The browser does not scroll for a finger made in a
 * script, so set `scrollTop` first to stand for a list that was scrolled.
 */
async function finger(target: Element, { x = 0, y = 0, ms = 160 }) {
  const box = target.getBoundingClientRect();
  const from = { x: box.left + box.width / 2, y: box.top + Math.min(box.height / 2, 40) };
  const send = (type: string, part: number) => {
    const touch = new Touch({ identifier: 1, target, clientX: from.x + x * part, clientY: from.y + y * part });
    const lifted = type === 'touchend';
    target.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: lifted ? [] : [touch], targetTouches: lifted ? [] : [touch], changedTouches: [touch] }));
  };
  send('touchstart', 0);
  for (let step = 1; step <= 8; step += 1) {
    await wait(ms / 8);
    send('touchmove', step / 8);
  }
  send('touchend', 1);
}

/** Every bottom sheet's check: a short or a sideways drag leaves it open, a swipe down from `from` closes it. */
export async function swipeCloses(sheet: HTMLElement, from: Element) {
  await finger(from, { y: 40, ms: 400 });
  await finger(from, { x: 160 });
  // Longer than the closing slide: a sheet on its way out would be gone.
  await wait(400);
  await expect(sheet).toBeVisible();
  await finger(from, { y: 240 });
  await waitFor(() => expect(sheet).not.toBeInTheDocument());
}

/** A long sheet's check: with `list` in the middle, a swipe down over it only scrolls; back at its top, the same swipe closes the sheet. */
export async function scrollsBeforeItCloses(sheet: HTMLElement, list: HTMLElement) {
  await expect(list.scrollHeight - list.clientHeight, 'the sheet has nothing to scroll').toBeGreaterThan(40);
  list.scrollTop = (list.scrollHeight - list.clientHeight) / 2;
  await finger(list, { y: 240 });
  await wait(400);
  await expect(sheet).toBeVisible();
  list.scrollTop = 0;
  await finger(list, { y: 240 });
  await waitFor(() => expect(sheet).not.toBeInTheDocument());
}
