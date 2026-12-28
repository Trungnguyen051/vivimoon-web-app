import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http } from 'msw';
import { expect, fn, screen, waitFor } from 'storybook/test';
import { fail } from '@/.storybook/handlers';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { CancelOrderDialog } from './cancel-order-dialog';

const dict = getDictionary('vi');
const t = dict.orders.cancel;
const CODE = 'VVM-SEED0001';

/**
 * The pop-up "Huỷ đơn hàng #{code}?" of the order card and the order detail (desktop `1295:28995`, mobile `1355:25985`): one of five reasons
 * with the first picked, a note box for "Lý do khác" with its counter, the refund line and "Bỏ qua" / "Huỷ đơn hàng". It is the confirm: the red
 * button sends the cancel (answered here by Mock Service Worker from the orders mock) and a refusal is a red line in the pop-up. Use the kit
 * `Dialog` for any other pop-up.
 *
 * @summary The cancel-order pop-up at 1440 and 375: the first reason, "Lý do khác" with a note, a refusal and the missing note.
 */
const meta = {
  title: 'Commerce/CancelOrderDialog',
  component: CancelOrderDialog,
  // Contrast rule off until the owner rules on the Figma colour contrast of "Bỏ qua", gold text on white (docs/reports/a11y-design-violations.md D1); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen', nextjs: { appDirectory: true } },
  args: {
    order: { id: 'order-seed-1', code: CODE, payment: { method: 'qr', status: 'paid' } }, open: true, onOpenChange: fn(), onCancelled: fn(), dict: t, closeLabel: dict.common.close,
  },
} satisfies Meta<typeof CancelOrderDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

const desktop = { globals: { viewport: { value: 'desktop' } } } as const;
const mobile = { globals: { viewport: { value: 'mobile' } } } as const;

/** The pop-up portals out of the canvas, so it is found on the whole page; it fades in, so wait for its first frame to pass. */
const popup = async () => {
  const dialog = await screen.findByRole('dialog', { name: fill(t.title, { code: CODE }) });
  await waitFor(() => expect(dialog).not.toHaveAttribute('data-starting-style'));
  return dialog;
};

const firstReason: Story['play'] = async ({ userEvent }) => {
  await popup();
  const radios = screen.getAllByRole('radio');
  await expect(radios).toHaveLength(5);
  await expect(radios[0]).toBeChecked();
  await expect(screen.getByText(t.refund)).toBeVisible();
  await userEvent.click(screen.getByRole('radio', { name: t.reasons.duplicate }));
  await expect(screen.getByRole('radio', { name: t.reasons.duplicate })).toBeChecked();
  await userEvent.click(radios[0]);
};

/** @summary Use to check the pop-up as the frame draws it at 1440 (1295:28995): the title with the code, the intro, five radios with the first picked, the refund box, "Bỏ qua" and the red "Huỷ đơn hàng". */
export const FirstReasonDesktop: Story = { ...desktop, play: firstReason };

/** @summary Use to check the same pop-up on a phone (1355:25985): the 343px pop-up with smaller text and the long second reason on two lines. */
export const FirstReasonMobile: Story = { ...mobile, play: firstReason };

const cashOnDelivery: Pick<Story, 'args' | 'play'> = {
  args: { order: { id: 'order-seed-1', code: CODE, payment: { method: 'cod', status: 'pending' } } },
  play: async () => {
    await popup();
    await expect(screen.queryByText(t.refund)).toBeNull();
  },
};

/** @summary Use to check the pop-up of a cash-on-delivery order at 1440: no refund box, as nothing was paid (designer answer 36). */
export const CashOnDeliveryDesktop: Story = { ...desktop, ...cashOnDelivery };

/** @summary Use to check the pop-up of a cash-on-delivery order on a phone: no refund box. */
export const CashOnDeliveryMobile: Story = { ...mobile, ...cashOnDelivery };

// By keyboard, as a keyboard user reaches it: arrowing onto "Lý do khác" keeps focus on the radio (free to arrow back), and Tab goes to
// the note. (Picked by pointer, the note takes focus at once: the unit tests hold that case.)
const otherReason: Story['play'] = async ({ userEvent }) => {
  await popup();
  const first = screen.getByRole('radio', { name: t.reasons['change-product'] });
  await waitFor(() => expect(first).toHaveFocus());
  await userEvent.keyboard('{ArrowUp}');
  const other = screen.getByRole('radio', { name: t.reasons.other });
  await expect(other).toBeChecked();
  await expect(other).toHaveFocus();
  await userEvent.tab();
  const note = screen.getByRole('textbox', { name: t.noteLabel });
  await expect(note).toHaveFocus();
  await userEvent.type(note, 'Không còn nhu cầu mua nữa');
  await expect(screen.getByText(fill(t.noteCount, { count: 'Không còn nhu cầu mua nữa'.length, max: 200 }))).toBeVisible();
};

/** @summary Use to check "Lý do khác" at 1440 (not drawn; note 1295:29428), reached by keyboard: the note box opens under the radios, Tab puts focus in it, and the counter reads "25/200". */
export const OtherReasonDesktop: Story = { ...desktop, play: otherReason };

/** @summary Use to check "Lý do khác" on a phone: the box and its counter between the radios and the refund box. */
export const OtherReasonMobile: Story = { ...mobile, play: otherReason };

const noteRequired: Story['play'] = async ({ userEvent }) => {
  await popup();
  await userEvent.click(screen.getByRole('radio', { name: t.reasons.other }));
  await userEvent.click(screen.getByRole('button', { name: t.confirm }));
  await expect(await screen.findByText(t.noteRequired)).toHaveAttribute('role', 'alert');
  await expect(screen.getByRole('textbox', { name: t.noteLabel })).toBeInvalid();
};

/** @summary Use to check "Lý do khác" chosen and confirmed with an empty box at 1440: the field's border red and "Vui lòng nhập thông tin" under it; nothing is sent. */
export const NoteRequiredDesktop: Story = { ...desktop, play: noteRequired };

const refused: Story['play'] = async ({ args, userEvent }) => {
  await popup();
  await userEvent.click(screen.getByRole('button', { name: t.confirm }));
  await expect(await screen.findByText(t.errors.conflict)).toHaveAttribute('role', 'alert');
  await expect(args.onCancelled).not.toHaveBeenCalled();
  await expect(screen.getByRole('button', { name: t.confirm })).toBeEnabled();
  // The frames draw no focus ring: move focus to the pop-up itself (a blur would let the focus trap put it back on the first radio, with a ring) and let it settle.
  screen.getByRole('dialog').focus();
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
};

/** @summary Use to check a refused cancel at 1440 (not drawn): the order can no longer be cancelled, so a red line shows above the buttons and the pop-up stays. */
export const RefusedDesktop: Story = {
  ...desktop,
  beforeEach: ({ msw }) => { msw.use(http.post('/api/orders/:id/cancel', () => fail('conflict', 'a shipped order cannot be cancelled'))); },
  play: refused,
};

/** @summary Use to check a refused cancel on a phone: the same red line in the 343px pop-up. */
export const RefusedMobile: Story = {
  ...mobile,
  beforeEach: ({ msw }) => { msw.use(http.post('/api/orders/:id/cancel', () => fail('conflict', 'a shipped order cannot be cancelled'))); },
  play: refused,
};
