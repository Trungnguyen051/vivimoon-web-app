import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { AddressCard } from '@/app/[locale]/account/addresses/address-card';
import type { SavedAddress } from '@/lib/api/schemas/account';
import { getDictionary } from '@/lib/i18n/dictionaries';

const dict = getDictionary('vi');
const t = dict.addresses;

const ADDRESS: SavedAddress = { id: 'a1', recipient: 'Nguyễn Văn A', phone: '0938 123 123', line1: 'xxx đường yyy', ward: 'Phường Đại Mỗ', province: 'Hà Nội', isDefault: false };

/**
 * One saved Address as a card ("Account/ Address card", desktop `1297:30817` default and `1297:30858` other; mobile `1357:27062` and
 * `1357:27106`): the recipient and phone, the address line, "Sửa" and, on a card that is not the default, "Đặt làm mặc định". The
 * default is grey with its badge and no second button; a phone writes "Mặc định". For the whole page use `AddressesPage`.
 *
 * @summary The address card at 1440 and 375: a non-default Address and the default with its badge.
 */
const meta = {
  title: 'Account/AddressCard',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1 the badge's gold text on its tint, D2 white on the gold "Đặt làm mặc định"); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, nextjs: { appDirectory: true } },
  decorators: [(Story) => <div className="-m-6 p-4 lg:p-10"><Story /></div>],
  args: { dict: t, onEdit: fn(), onSetDefault: fn() },
  render: (args) => <AddressCard {...args} />,
} satisfies Meta<Parameters<typeof AddressCard>[0]>;
export default meta;
type Story = StoryObj<typeof meta>;

const desktopGlobals = { globals: { viewport: { value: 'desktop' } } } as const;
const mobileGlobals = { globals: { viewport: { value: 'mobile' } } } as const;

const other: Story = {
  args: { address: ADDRESS, desktop: true },
  play: async ({ canvas, args, userEvent: user }) => {
    await expect(canvas.queryByText(t.defaultBadge)).not.toBeInTheDocument();
    await user.click(canvas.getByRole('button', { name: t.edit }));
    await expect(args.onEdit).toHaveBeenCalledWith(ADDRESS);
    await user.click(canvas.getByRole('button', { name: t.setDefault }));
    await expect(args.onSetDefault).toHaveBeenCalledWith(ADDRESS);
  },
};

const isDefault: Story = {
  args: { address: { ...ADDRESS, id: 'a2', recipient: 'Nguyễn Minh Anh', line1: '123 Nguyễn Huệ', ward: 'Phường Bến Nghé', province: 'TP. Hồ Chí Minh', isDefault: true }, desktop: true },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText(args.desktop ? t.defaultBadge : t.defaultBadgeShort)).toBeVisible();
    await expect(canvas.getByRole('button', { name: t.edit })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: t.setDefault })).not.toBeInTheDocument();
  },
};

/** @summary Use to check a non-default card at 1440: white, "Sửa" and "Đặt làm mặc định" at the right (1297:30858). */
export const OtherDesktop: Story = { ...desktopGlobals, ...other };
/** @summary Use to check a non-default card on a phone: 12px padding, the two buttons at the right (1357:27106). */
export const OtherMobile: Story = { ...mobileGlobals, ...other, args: { ...other.args, desktop: false } };
/** @summary Use to check the default card at 1440: grey, the badge "Địa chỉ mặc định" at the right of the name row and "Sửa" alone (1297:30817). */
export const DefaultDesktop: Story = { ...desktopGlobals, ...isDefault };
/** @summary Use to check the default card on a phone: the badge "Mặc định" at the left of the action row, "Sửa" at the right (1357:27062). */
export const DefaultMobile: Story = { ...mobileGlobals, ...isDefault, args: { ...isDefault.args, desktop: false } };
