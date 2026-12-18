import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { Footer } from './footer';

/** The footer frames: desktop `1095:7847` (1440) and mobile `1157:42866` (375), spec #326. */
const meta = {
  title: 'Shell/Footer',
  parameters: { layout: 'fullscreen' },
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

// Full bleed: `-m-6` undoes the preview decorator's padding, and the footer's own `mt-24` would leave white above the band.
const Frame = ({ width }: { width: number }) => (
  <div data-screenshot-width={width} className="-m-6 [&>footer]:mt-0">
    <Footer locale="vi" dict={getDictionary('vi')} />
  </div>
);

export const Desktop: Story = { render: () => <Frame width={1440} /> };
export const Mobile: Story = { render: () => <Frame width={375} /> };
