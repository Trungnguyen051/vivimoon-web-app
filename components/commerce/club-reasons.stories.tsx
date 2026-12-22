import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { ClubReasons } from './club-reasons';

const dict = getDictionary('vi').loyaltyClub.reasons;

/**
 * The first section under the Loyalty Lookup, edge to edge: four across at 1440 (`1007:2998`), two by two at 375 (`1139:11851`).
 *
 * @summary The reasons to join the member club, at 1440 and 375.
 */
const meta = {
  title: 'Commerce/ClubReasons',
  component: ClubReasons,
  args: { dict },
  /** `-m-6` undoes the preview's padding: the band runs edge to edge. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(4);
    await expect(getComputedStyle(canvas.getByRole('region', { name: dict.title })).backgroundColor).toBe('rgb(244, 240, 232)');
  },
} satisfies Meta<typeof ClubReasons>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use for the reasons at 1440 (`1007:2998`): 96px drawings, four across. */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } } };
/** @summary Use for the reasons on a phone (`1139:11851`): 64px drawings, two by two. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } } };
