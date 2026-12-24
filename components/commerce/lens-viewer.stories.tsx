import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fireEvent, waitFor } from 'storybook/test';
import { dragFinger } from '@/components/ui/drawer-play';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { LensViewer } from './lens-viewer';

const dict = getDictionary('vi');
/** Seven pictures, as the page top frames draw them: the mock's lens pictures stand in. */
const SEVEN = [...new Set(products.flatMap((p) => p.images))].slice(0, 7);

/**
 * The product page's gallery, pictures only (spec #384): desktop `1095:26210` (the column of
 * thumbnails and the arrows), mobile `1129:2451` (full width, the counter and a row of thumbnails).
 */
const meta = {
  title: 'Commerce/LensViewer',
  component: LensViewer,
  args: { images: SEVEN, alt: 'Honey Choco', common: dict.common },
} satisfies Meta<typeof LensViewer>;

export default meta;
type Story = StoryObj<typeof meta>;

type Canvas = Parameters<NonNullable<Story['play']>>[0]['canvas'];

const left = (element: Element) => element.getBoundingClientRect().left;
/** Waits until picture `n` is the one in view and has stopped in the gallery's box, with its thumbnail in sight; a glide takes about a second. */
const restsAt = (canvas: Canvas, n: number) => waitFor(async () => {
  const slide = canvas.getByRole('group', { name: `${n}/${SEVEN.length}` });
  await expect(left(slide)).toBeCloseTo(left(canvas.getByTestId('lens-viewer-main')), 1);
  const thumbnail = canvas.getByRole('button', { name: `Ảnh ${n}: Honey Choco` });
  await expect(thumbnail).toHaveAttribute('aria-current', 'true');
  const [row, own] = [thumbnail.parentElement!, thumbnail].map((element) => element.getBoundingClientRect());
  await expect(own.left >= row.left && own.right <= row.right && own.top >= row.top && own.bottom <= row.bottom).toBe(true);
}, { timeout: 5000 });

/** @summary Use to check the desktop gallery against `1095:26210`: thumbnails beside the picture; the arrows and a mouse drag walk the pictures. */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  decorators: [(Story) => <div className="-m-6 w-[704px] px-10 pt-2"><Story /></div>],
  play: async ({ canvas, userEvent }) => {
    const box = canvas.getByTestId('lens-viewer-main');
    const { width, top } = box.getBoundingClientRect();
    const at = (part: number) => ({ clientX: left(box) + width * part, clientY: top + 100, button: 0, buttons: 1 });
    const next = canvas.getByRole('button', { name: dict.common.next });
    const stands = left(next);
    await fireEvent.mouseDown(canvas.getByRole('group'), at(0.8));
    for (const part of [0.7, 0.6, 0.5, 0.4, 0.3]) await fireEvent.mouseMove(document, at(part));
    // The picture follows the pointer; the arrow does not.
    await waitFor(() => expect(left(canvas.getByRole('group'))).toBeLessThan(left(box) - 50));
    await expect(left(next)).toBe(stands);
    await fireEvent.mouseUp(document, at(0.3));
    await restsAt(canvas, 2);
    // Back round the start: the last thumbnail comes into sight in its column.
    await userEvent.click(canvas.getByRole('button', { name: dict.common.previous }));
    await userEvent.click(canvas.getByRole('button', { name: dict.common.previous }));
    await restsAt(canvas, SEVEN.length);
    await userEvent.click(next);
    await restsAt(canvas, 1);
    await userEvent.click(canvas.getByRole('button', { name: dict.common.next }));
    await expect(canvas.getByRole('button', { name: 'Ảnh 2: Honey Choco' })).toHaveAttribute('aria-current', 'true');
    await userEvent.click(canvas.getByRole('button', { name: dict.common.previous }));
    await expect(canvas.getByRole('button', { name: 'Ảnh 1: Honey Choco' })).toHaveAttribute('aria-current', 'true');
    await restsAt(canvas, 1);
  },
};

/** @summary Use to check the phone gallery against `1129:2451`: the picture full width with "{current}/{total}", thumbnails under it, no arrows; a finger swipes the pictures, and the counter stands still. */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  decorators: [(Story) => <div className="-m-6 px-4"><Story /></div>],
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText(`1/${SEVEN.length}`)).toBeVisible();
    // By its label: the arrows are `display: none` here, so out of the accessibility tree.
    await expect(canvas.getByLabelText(dict.common.next)).not.toBeVisible();
    const main = canvas.getByTestId('lens-viewer-main');
    const counter = canvas.getByText(`1/${SEVEN.length}`);
    const stands = counter.getBoundingClientRect().right;
    const swipe = dragFinger(canvas.getByRole('group'), { x: -200, ms: 400 });
    await waitFor(() => expect(left(canvas.getByRole('group'))).toBeLessThan(left(main) - 50));
    await expect(counter.getBoundingClientRect().right).toBe(stands);
    await swipe;
    await restsAt(canvas, 2);
    await expect(counter).toHaveTextContent(`2/${SEVEN.length}`);
    // Back, and on round the start.
    await dragFinger(canvas.getByRole('group'), { x: 200 });
    await restsAt(canvas, 1);
    await dragFinger(canvas.getByRole('group'), { x: 200 });
    await restsAt(canvas, SEVEN.length);
    await userEvent.click(canvas.getByRole('button', { name: 'Ảnh 3: Honey Choco' }));
    await expect(canvas.getByText(`3/${SEVEN.length}`)).toBeVisible();
    await restsAt(canvas, 3);
    // The row glides back to its start.
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Ảnh 3: Honey Choco' }).parentElement!.scrollLeft).toBe(0));
  },
};
