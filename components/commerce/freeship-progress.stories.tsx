import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { formatPrice } from '@/lib/utils/format';
import { FreeshipProgress } from './freeship-progress';

const dict = getDictionary('vi');

/** The cart's Freeship bar: desktop `1097:65896`, mobile `1131:8457`. Left out of the card once free shipping is reached. */
const meta = {
  title: 'Commerce/FreeshipProgress',
  component: FreeshipProgress,
  args: { currency: 'VND', locale: 'vi', dict: dict.freeship },
  decorators: [(Story) => <div className="w-[343px] max-w-[calc(100vw-2rem)] lg:w-[454px]"><Story /></div>],
} satisfies Meta<typeof FreeshipProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Mock data: a cart 110.000₫ short of the 300.000₫ threshold. */
const MOCK = { threshold: 300_000, missing: 110_000 };

const play: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText(fill(dict.freeship.remaining, { amount: formatPrice(MOCK.missing, 'VND', 'vi') }))).toBeVisible();
  await expect(canvas.getByText(formatPrice(MOCK.threshold, 'VND', 'vi'))).toBeVisible();
  await expect(canvas.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '63');
};

/** @summary Use it in the voucher card while the response carries `freeShipping`: the amount still missing, a fill and the threshold at the right end. Frame 1097:65896. */
export const Desktop: Story = { args: { freeShipping: MOCK }, globals: { viewport: { value: 'desktop' } }, play };
/** @summary The same bar on a phone, with the smaller type. Frame 1131:8457. */
export const Mobile: Story = { args: { freeShipping: MOCK }, globals: { viewport: { value: 'mobile' } }, play };
