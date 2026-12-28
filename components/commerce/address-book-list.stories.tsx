import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { SavedAddress } from '@/lib/api/schemas/account';
import { AddressBookList } from './address-book-list';

const dict = getDictionary('vi');
const t = dict.addressBook;

const base = { recipient: 'Nguyễn Văn A', phone: '0938 123 123', line1: 'xxx đường yy', ward: 'Đại Mỗ', province: 'Hà Nội' };
const TWO: SavedAddress[] = [
  { ...base, id: 'a1', isDefault: true },
  { ...base, id: 'a2', recipient: 'Nguyễn Văn B', phone: '0938 124 124', ward: 'Bến Nghé', province: 'Hồ Chí Minh', isDefault: false },
];
const LONG: SavedAddress[] = Array.from({ length: 8 }, (_, i) => ({ ...TWO[1], id: `l${i}`, recipient: `Người nhận ${i + 1}`, isDefault: i === 0 }));

/**
 * The Address Book pop-up's list from props, shown inside the pop-up's white card: Figma frames `1098:76839`
 * (list, 1440), `1098:77198` (long list), `1098:76642` (empty), `1434:29077` (list, 375) and `1434:29072` (empty, 375).
 * At 375 the long list scrolls inside the pop-up.
 *
 * @summary Stories of the Address Book's list: two Addresses, a long list, empty and at the limit, at 1440 and 375.
 */
const meta = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  title: 'Commerce/AddressBookList',
  component: AddressBookList,
  args: { addresses: TWO, limit: 10, desktop: true, dict, onUse: fn(), onEdit: fn(), onAdd: fn() },
  decorators: [(Story) => (
    <div className="flex max-h-[720px] w-full max-w-[343px] flex-col max-lg:w-[calc(100vw-2rem)] rounded-3xl bg-white p-6 lg:max-w-[640px] lg:p-8">
      <h2 className="pb-4 text-title-24 lg:text-title-32">{t.title}</h2>
      <Story />
    </div>
  )],
} satisfies Meta<typeof AddressBookList>;

export default meta;
type Story = StoryObj<typeof meta>;

const desktop = { viewport: { value: 'desktop' } };
const mobile = { viewport: { value: 'mobile' } };

const listPlay: Story['play'] = async ({ canvas, args, userEvent }) => {
  await expect(canvas.getAllByRole('button', { name: t.use })).toHaveLength(args.addresses.length);
  await userEvent.click(canvas.getAllByRole('button', { name: t.use })[0]);
  await expect(args.onUse).toHaveBeenCalledWith(args.addresses[0]);
};
const emptyPlay: Story['play'] = async ({ canvas, args, userEvent }) => {
  await expect(canvas.getByText(t.empty)).toBeInTheDocument();
  await userEvent.click(canvas.getByRole('button', { name: t.addNow }));
  await expect(args.onAdd).toHaveBeenCalled();
};
const limitPlay: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByRole('button', { name: t.add })).toBeDisabled();
};

export const TwoAddresses: Story = { globals: desktop, play: listPlay };
export const TwoAddressesMobile: Story = { args: { desktop: false }, globals: mobile, play: listPlay };
export const LongList: Story = { args: { addresses: LONG }, globals: desktop, play: listPlay };
export const LongListMobile: Story = { args: { addresses: LONG, desktop: false }, globals: mobile, play: listPlay };
export const Empty: Story = { args: { addresses: [] }, globals: desktop, play: emptyPlay };
export const EmptyMobile: Story = { args: { addresses: [], desktop: false }, globals: mobile, play: emptyPlay };
export const AtTheLimit: Story = { args: { limit: 2 }, globals: desktop, play: limitPlay };
export const AtTheLimitMobile: Story = { args: { limit: 2, desktop: false }, globals: mobile, play: limitPlay };
