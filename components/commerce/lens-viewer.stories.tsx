import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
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

/** @summary Use to check the desktop gallery against `1095:26210`: thumbnails beside the picture, the arrows walk the pictures. */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  decorators: [(Story) => <div className="-m-6 w-[704px] px-10 pt-2"><Story /></div>],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: dict.common.next }));
    await expect(canvas.getByRole('button', { name: 'Ảnh 2: Honey Choco' })).toHaveAttribute('aria-current', 'true');
    await userEvent.click(canvas.getByRole('button', { name: dict.common.previous }));
    await expect(canvas.getByRole('button', { name: 'Ảnh 1: Honey Choco' })).toHaveAttribute('aria-current', 'true');
  },
};

/** @summary Use to check the phone gallery against `1129:2451`: the picture full width with "{current}/{total}", thumbnails under it, no arrows. */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  decorators: [(Story) => <div className="-m-6 px-4"><Story /></div>],
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText(`1/${SEVEN.length}`)).toBeVisible();
    // `hidden: true`: the arrows are `display: none` here, so out of the accessibility tree.
    await expect(canvas.getByRole('button', { name: dict.common.next, hidden: true })).not.toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Ảnh 3: Honey Choco' }));
    await expect(canvas.getByText(`3/${SEVEN.length}`)).toBeVisible();
  },
};
