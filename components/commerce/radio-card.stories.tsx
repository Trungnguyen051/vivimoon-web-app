import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { Flash } from '@untitledui/icons';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { RadioGroup } from '@/components/ui/radio-group';
import { RadioCard } from './radio-card';
import momo from '@/assets/payment/momo.png';

/** The card's props, plus the group's: the pick and what hears of a new one. */
type Args = React.ComponentProps<typeof RadioCard> & { picked: string | null; onPick: (value: string) => void };

/** One option of a checkout choice. Figma frames `1097:68315` (desktop) and `1133:8658` (mobile). */
const meta = {
  title: 'Commerce/RadioCard',
  component: RadioCard,
  args: { value: 'express', picked: null, onPick: fn(), icon: Flash, title: 'Hoả tốc (1-2 giờ)' },
  render: ({ picked, onPick, ...card }) => (
    <RadioGroup aria-label={getDictionary('vi').checkout.shipping.title} value={picked} onValueChange={onPick} className="w-full max-w-[400px]">
      <RadioCard {...card} />
    </RadioGroup>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The drawn corners of the card and of its icon tile (#444). */
async function corners(canvas: Parameters<NonNullable<Story['play']>>[0]['canvas'], card: string, tile: string) {
  const label = canvas.getByRole('radio').closest('label')!;
  await expect(getComputedStyle(label).borderRadius).toBe(card);
  await expect(getComputedStyle(label.querySelector('svg')!.parentElement!).borderRadius).toBe(tile);
}

/** @summary Use it for an option not picked yet; pressing it, anywhere on the card, tells the group. */
export const Off: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('radio', { name: 'Hoả tốc (1-2 giờ)' })).not.toBeChecked();
    await userEvent.click(canvas.getByText('Hoả tốc (1-2 giờ)'));
    await expect(args.onPick).toHaveBeenCalledWith('express');
    await corners(canvas, '16px', '16px');
  },
};

/** Browser check (the stories run in Chromium): a picked card has the gold border and no fill, so the white shows. */
const pickedLook: Story['play'] = async ({ canvas }) => {
  const label = canvas.getByRole('radio').closest('label');
  if (!label) throw new Error('The radio is not inside its card');
  const card = getComputedStyle(label);
  await expect(canvas.getByRole('radio')).toBeChecked();
  // The card's colours transition (`transition-colors`): wait for the end of it.
  await waitFor(() => expect(card.borderTopColor).toBe('rgb(153, 126, 79)'));
  await expect(card.backgroundColor).toBe('rgb(255, 255, 255)');
};

/** @summary The picked option: a gold border (Primary/04) on white and the radio on, as frame 1098:72279 draws it. */
export const On: Story = { args: { picked: 'express' }, globals: { viewport: { value: 'desktop' } }, play: pickedLook };

/** @summary The picked card on a phone: the desktop look, a gold border on white. The mobile frame 1133:9229 draws a cream fill; it is not applied (the designer's answer of 21 Dec: the desktop look on mobile too). */
export const OnMobile: Story = { args: { picked: 'express' }, globals: { viewport: { value: 'mobile' } }, play: pickedLook };

/** @summary The same card on a phone: 32px tile, 14px label, corners 12 and 8. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } }, play: ({ canvas }) => corners(canvas, '12px', '8px') };

/** @summary An option whose tile is a picture, as the MoMo mark is. */
export const WithMark: Story = { args: { icon: undefined, mark: momo, title: 'Ví điện tử Momo', value: 'ewallet' }, globals: { viewport: { value: 'desktop' } } };
