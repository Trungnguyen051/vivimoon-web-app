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

// Full bleed: `-m-6` undoes the preview decorator's padding.
const Frame = () => (
  <div className="-m-6">
    <Footer locale="vi" dict={getDictionary('vi')} />
  </div>
);

/**
 * Use to check the four footer columns laid in a row at 1440.
 *
 * @summary The footer as drawn at the desktop width.
 */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, render: () => <Frame /> };
/**
 * Use to check the stacked order (contact, social, Hỗ trợ, stores) at 375.
 *
 * @summary The footer as drawn at the mobile width.
 */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } }, render: () => <Frame /> };
