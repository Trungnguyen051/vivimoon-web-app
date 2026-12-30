import { expect, waitFor } from 'storybook/test';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * One finger on `target`, moved by `x` and `y` px in about `ms`, then lifted. The browser does not scroll for a finger made in a
 * script, so scroll it first to stand for a list that was scrolled.
 */
export async function dragFinger(target: Element, { x = 0, y = 0, ms = 160 }) {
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

async function staysOpen(sheet: HTMLElement) {
  // Longer than the closing slide: a sheet on its way out would be gone.
  await wait(400);
  await expect(sheet).toBeVisible();
}

/**
 * Every bottom sheet's check: a short or a sideways drag leaves it open; a swipe down from `from`, its title unless told, closes it
 * and gives focus back to `opener`.
 */
export async function swipeCloses(sheet: HTMLElement, opener: HTMLElement, from: Element = sheet.querySelector('[data-slot="drawer-title"]')!) {
  await waitFor(() => expect(sheet).toContainElement(document.activeElement as HTMLElement));
  await dragFinger(from, { y: 40, ms: 400 });
  await dragFinger(from, { x: 160 });
  await staysOpen(sheet);
  await dragFinger(from, { y: 240 });
  await waitFor(() => expect(sheet).not.toBeInTheDocument());
  await waitFor(() => expect(opener).toHaveFocus());
  opener.blur();
}

/** A long sheet's check: with its list in the middle, a swipe down over it only scrolls; back at its top, the same swipe closes the sheet. */
export async function scrollsBeforeItCloses(sheet: HTMLElement, opener: HTMLElement) {
  const scrolls = (el: Element) => getComputedStyle(el).overflowY === 'auto' && el.scrollHeight - el.clientHeight > 40;
  const list = [...sheet.querySelectorAll<HTMLElement>('*')].find(scrolls)!;
  await expect(list, 'the sheet has nothing to scroll').toBeDefined();
  // At once: a list may scroll smoothly (quick-add's).
  list.scrollTo({ top: (list.scrollHeight - list.clientHeight) / 2, behavior: 'instant' });
  await dragFinger(list, { y: 240 });
  await staysOpen(sheet);
  list.scrollTo({ top: 0, behavior: 'instant' });
  await dragFinger(list, { y: 240 });
  await waitFor(() => expect(sheet).not.toBeInTheDocument());
  await waitFor(() => expect(opener).toHaveFocus());
  opener.blur();
}
