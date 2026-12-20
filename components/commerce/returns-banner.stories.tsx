import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { returnsBanner } from '@/content/mock/products-home';
import { ReturnsBanner } from './returns-banner';

/** Products Home's returns banner, the mock read's picture: desktop `1094:5981`, mobile `1122:496`. */
const meta = {
  title: 'Commerce/ReturnsBanner',
  component: ReturnsBanner,
  /** Full bleed: `-m-6` undoes the preview's padding, so the section spans the frame as it does on the page. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  args: { src: returnsBanner.src, alt: returnsBanner.alt.vi },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: returnsBanner.alt.vi }).closest('a')).toBeNull();
  },
} satisfies Meta<typeof ReturnsBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check the banner at 1440 against `1094:5981`: the whole picture at its drawn ratio. */
export const DefaultDesktop: Story = { globals: { viewport: { value: 'desktop' } } };
/** @summary Use to check the banner on a phone against `1122:496`: a 130px strip cut from the same picture. */
export const DefaultMobile: Story = { globals: { viewport: { value: 'mobile' } } };
