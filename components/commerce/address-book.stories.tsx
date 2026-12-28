import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, screen, waitFor } from 'storybook/test';
import { http } from 'msw';
import { fail } from '@/.storybook/handlers';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useSessionStore } from '@/features/session/session-store';
import { AddressBook } from './address-book';

const dict = getDictionary('vi');
const t = dict.addressBook;

/**
 * The member's Address Book pop-up, open (frames `1098:76839` list and `1098:78433` edit at 1440; `1434:29077` and
 * `1136:11153` at 375). It reads and writes `/api/account/addresses` from the browser: Mock Service Worker answers
 * from the account mock, which starts each story with the seed member's two saved Addresses.
 *
 * @summary The Address Book pop-up: the list, the edit and add views, and a failed load, at 1440 and 375.
 */
const meta = {
  title: 'Commerce/AddressBook',
  component: AddressBook,
  parameters: { nextjs: { appDirectory: true } },
  args: { open: true, onOpenChange: fn(), onUse: fn(), dict },
  render: function Render(args) {
    const [open, setOpen] = useState(args.open);
    return <AddressBook {...args} open={open} onOpenChange={setOpen} />;
  },
  beforeEach: () => useSessionStore.setState({ user: { id: 'u-001', name: 'Nguyễn Thị Mai', phone: '0912345678' }, status: 'authenticated' }),
} satisfies Meta<typeof AddressBook>;

export default meta;
type Story = StoryObj<typeof meta>;

const desktop = { globals: { viewport: { value: 'desktop' } } } as const;
const mobile = { globals: { viewport: { value: 'mobile' } } } as const;

/** The pop-up portals out of the story's canvas: wait for its title, then for the list the browser read. */
const listShown = (badge: string): NonNullable<Story['play']> => async () => {
  await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());
  await expect(await screen.findByText('12 Lê Lợi, Bến Nghé, Hồ Chí Minh')).toBeVisible();
  await expect(screen.getByText(badge)).toBeVisible();
};

/** Opens the second (not default) Address's edit view, where "Xoá địa chỉ" shows. */
const editShown = (badge: string): NonNullable<Story['play']> => async (context) => {
  const { userEvent } = context;
  await listShown(badge)(context);
  await userEvent.click(screen.getAllByRole('button', { name: t.edit })[1]);
  await expect(await screen.findByRole('heading', { name: t.editTitle })).toBeVisible();
  await expect(screen.getByRole('button', { name: t.remove })).toBeVisible();
  await expect(screen.getByLabelText(dict.checkout.email)).toBeInTheDocument();
};

/** @summary The member's two saved Addresses, the default badged, each with "Sửa" and "Sử dụng", at 1440. Frame 1098:76839. */
export const ListDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...desktop, play: listShown(t.defaultBadge) };

/** @summary The same list on a phone. Frame 1434:29077. */
export const ListMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...mobile, play: listShown(t.defaultBadgeShort) };

/** @summary "Sửa địa chỉ" for a non-default Address: the form with its email, the round default tick, "Xoá địa chỉ" and "Lưu chỉnh sửa", at 1440. Frame 1098:78433. */
export const EditDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...desktop, play: editShown(t.defaultBadge) };

/** @summary The same edit view on a phone. Frame 1136:11153. */
export const EditMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...mobile, play: editShown(t.defaultBadgeShort) };

/** @summary "Thêm địa chỉ": the empty form with "Lưu địa chỉ" and no "Xoá địa chỉ", at 1440. */
export const AddDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...desktop,
  play: async (context) => {
    await listShown(t.defaultBadge)(context);
    await context.userEvent.click(screen.getByRole('button', { name: t.add }));
    await expect(await screen.findByRole('button', { name: t.saveNew })).toBeVisible();
    await expect(screen.queryByRole('button', { name: t.remove })).toBeNull();
  },
};

/** @summary The book's read fails: "Chưa tải được sổ địa chỉ." with "Thử lại", at 1440 (not drawn; today's behaviour). */
export const LoadFailedDesktop: Story = {
  ...desktop,
  beforeEach: ({ msw }) => msw.use(http.get('/api/account/addresses', () => fail('upstream_unavailable', 'Address book is down'))),
  play: async () => {
    await expect(await screen.findByText(new RegExp(t.loadFailed))).toBeVisible();
    await expect(screen.getByRole('button', { name: t.retry })).toBeVisible();
  },
};
