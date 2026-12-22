import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { popularKeywords } from '@/content/mock';
import { PopularKeywordChip } from './popular-keyword-chip';

/** One popular keyword as the design draws it on both widths (`1336:33832`, `1351:24424`; the kit's `1333:1330`). */
const meta = {
  title: 'Commerce/PopularKeywordChip',
  component: PopularKeywordChip,
  args: { keyword: popularKeywords.vi[0], locale: 'vi' },
  play: async ({ canvas }) => {
    const chip = canvas.getByRole('link', { name: 'Lens khoá ẩm' });
    await expect(chip).toHaveAttribute('href', '/vi/search?q=Lens+kho%C3%A1+%E1%BA%A9m');
    await expect(chip).toHaveStyle({ color: 'rgb(107, 79, 29)', backgroundColor: 'rgb(244, 240, 232)', borderTopColor: 'rgb(196, 176, 142)' });
  },
} satisfies Meta<typeof PopularKeywordChip>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use for each popular keyword a shopper can start from; the words are the link's own.
 * @summary The chip on desktop.
 */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } } };
/** @summary The same chip on a phone: same size and type. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } } };
