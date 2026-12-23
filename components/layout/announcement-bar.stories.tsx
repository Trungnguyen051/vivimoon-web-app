import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { AnnouncementBar } from './announcement-bar';
import { getDictionary } from '@/lib/i18n/dictionaries';

/** Mirrors the bar's frames (#331): three claims at 1440 (1095:7806), free shipping alone at 375 (1157:42580). */
const claims = getDictionary('vi').announcement;

/** `-m-6` cancels the preview's padding, so the bar spans the frame's width as it does on the page. */
function Frame() {
  return (
    <div className="-m-6">
      <AnnouncementBar claims={claims} />
    </div>
  );
}

const meta = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  title: 'Layout/AnnouncementBar', component: AnnouncementBar, args: { claims } } satisfies Meta<typeof AnnouncementBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use to check the three claims divided by `·` that the bar draws from `lg` up.
 *
 * @summary The bar with three claims at the desktop width.
 */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, render: () => <Frame /> };
/**
 * Use to check that only the free shipping claim shows, at 9px on one line, below `lg`.
 *
 * @summary The bar with free shipping alone at the mobile width.
 */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } }, render: () => <Frame /> };
