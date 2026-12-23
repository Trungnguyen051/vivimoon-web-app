import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locations } from '@/content/mock';
import { ProvinceWardSelect } from './province-ward-select';

const dict = getDictionary('vi');
const t = dict.checkout;

/** The Tỉnh/Thành phố and Phường/Xã pair, drawn from props; the read sits in `useLocations`. Figma frame `1098:78433`. */
const meta = {
  title: 'Commerce/ProvinceWardSelect',
  component: ProvinceWardSelect,
  args: {
    dict, province: '', ward: '', provinces: Object.keys(locations), wards: [],
    onProvinceChange: fn(), onWardChange: fn(), onRetry: fn(),
  },
  decorators: [(Story) => <div className="w-full max-w-[640px]"><Story /></div>],
} satisfies Meta<typeof ProvinceWardSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use it before a province is picked: the ward is disabled. */
export const Empty: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => { await expect(canvas.getByLabelText(t.ward)).toBeDisabled(); },
};
/** @summary A province and ward picked. */
export const Picked: Story = {
  args: { province: 'Hà Nội', ward: 'Đại Mỗ', wards: locations['Hà Nội'] },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => { await expect(canvas.getByLabelText(t.ward)).toHaveTextContent('Đại Mỗ'); },
};
/** @summary While the lists load both selects are disabled. */
export const Loading: Story = {
  args: { provincesLoading: true },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => { await expect(canvas.getByLabelText(t.province)).toBeDisabled(); },
};
/** @summary When the read fails: one notice under the selects, with "Thử lại". */
export const Failed: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: { failed: true },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: t.locations.retry }));
    await expect(args.onRetry).toHaveBeenCalledOnce();
  },
};
/** @summary The pair on a phone. */
export const Mobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: { province: 'Hà Nội', wards: locations['Hà Nội'] }, globals: { viewport: { value: 'mobile' } } };
