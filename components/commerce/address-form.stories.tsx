import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locations } from '@/content/mock';
import { AddressForm } from './address-form';

const dict = getDictionary('vi');
const t = dict.checkout;

const FILLED = {
  recipient: 'Nguyễn Thị Mai', phone: '0912345678', line1: '12 Lê Lợi', province: 'Hà Nội', ward: 'Đại Mỗ',
};
const EMPTY = { recipient: '', phone: '', line1: '', province: '', ward: '' };

/**
 * The fields of an Address, drawn from props (the locations read sits outside, in `useLocations`): the shared
 * form of the Address Book and the account address page. Figma frames `1098:78433` (desktop) and `1136:11153` (mobile).
 */
const meta = {
  title: 'Commerce/AddressForm',
  component: AddressForm,
  args: {
    dict, values: FILLED, onChange: fn(),
    locations: { provinces: Object.keys(locations), wards: locations['Hà Nội'] },
  },
  decorators: [(Story) => <div className="w-full max-w-[640px]"><Story /></div>],
} satisfies Meta<typeof AddressForm>;

export default meta;
type Story = StoryObj<typeof meta>;

const required = { recipient: t.errors.required, phone: t.errors.required, line1: t.errors.required, province: t.errors.required, ward: t.errors.required };
const desktop = { viewport: { value: 'desktop' } };
const mobile = { viewport: { value: 'mobile' } };

const editPlay: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByLabelText(t.recipient)).toHaveValue(FILLED.recipient);
  await expect(canvas.getByLabelText(t.ward)).toBeEnabled();
  await expect(canvas.getByLabelText(t.email)).toBeVisible();
};
const addPlay: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByLabelText(t.recipient)).toHaveValue('');
  await expect(canvas.getByLabelText(t.ward)).toBeDisabled();
};
const errorsPlay: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getAllByText(t.errors.required)).toHaveLength(5);
};

/** @summary Use it to edit a saved Address: every field filled, the ward list of its province open to pick from. */
export const Edit: Story = { args: { showEmail: true }, globals: desktop, play: editPlay };
/** @summary The same edit form on a phone. */
export const EditMobile: Story = { args: Edit.args, globals: mobile, play: editPlay };
/** @summary Use it to add an Address: empty fields, and the ward disabled until a province is picked. */
export const Add: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: { values: EMPTY, locations: { provinces: Object.keys(locations), wards: [] } }, globals: desktop, play: addPlay };
/** @summary The add form on a phone. */
export const AddMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: Add.args, globals: mobile, play: addPlay };
/** @summary Every required field empty after a save, each with its message. */
export const WithErrors: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: { values: EMPTY, errors: required, locations: Add.args!.locations }, globals: desktop, play: errorsPlay };
/** @summary The errors on a phone. */
export const WithErrorsMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: WithErrors.args, globals: mobile, play: errorsPlay };
