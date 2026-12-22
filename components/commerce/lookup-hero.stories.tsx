import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { ShieldTick, Star04, Stars01, Truck02 } from '@untitledui/icons';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { LookupHelper, LookupHero } from './lookup-hero';
import { OrderLookupForm } from './order-lookup-form';

const t = getDictionary('vi').tracking;

const order = {
  eyebrowIcon: <Truck02 />,
  eyebrow: t.eyebrow,
  title: t.title,
  text: t.subtitle,
  children: <OrderLookupForm locale="vi" dict={t} />,
};

// The loyalty page's words as drawn; the page and its form arrive with #469, so they are not in the dictionaries yet.
const loyalty = {
  eyebrowIcon: <><Star04 className="max-lg:hidden" /><Stars01 className="lg:hidden" /></>,
  eyebrow: 'Thành viên vivimoon',
  title: 'Tra cứu hạng thành viên',
  text: t.subtitle,
  children: (
    <div className="flex flex-col gap-4 lg:gap-6">
      <Field>
        <FieldLabel htmlFor="story-phone" className="leading-4 lg:leading-5">Số điện thoại</FieldLabel>
        <Input id="story-phone" type="tel" placeholder="Nhập số điện thoại" />
      </Field>
      <div className="flex flex-col gap-4">
        <Button size="lg" className="h-12 w-full">Tra cứu</Button>
        <LookupHelper icon={<ShieldTick />}>Mã OTP sẽ được gửi tới số điện thoại để xác thực</LookupHelper>
      </div>
    </div>
  ),
};

const box = (canvasElement: HTMLElement, slot: string) => canvasElement.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;

/** The frames' measures: the band's height and colour, and where the card sits over it. */
async function expectMeasures(canvasElement: HTMLElement, frame: 'desktop' | 'mobile') {
  const band = box(canvasElement, 'lookup-band').getBoundingClientRect();
  const card = box(canvasElement, 'lookup-card').getBoundingClientRect();
  const desktop = frame === 'desktop';
  await expect(getComputedStyle(box(canvasElement, 'lookup-band')).backgroundColor).toBe(desktop ? 'rgb(229, 229, 229)' : 'rgb(245, 245, 245)');
  await expect(band.height).toBe(desktop ? 400 : 180);
  await expect(Math.round(card.top - band.top)).toBe(desktop ? 317 : 110);
  await expect([Math.round(card.left - band.left), Math.round(card.width)]).toEqual(desktop ? [120, 1200] : [16, 343]);
}

/**
 * The top of both lookup pages, in each page's words. Desktop `1329:70173` (order) and `972:5090` (loyalty); phone
 * `2301:66520` and `1140:11943`.
 *
 * @summary The lookup hero in the order tracking and the loyalty words, at 1440 and 375.
 */
const meta = {
  title: 'Commerce/LookupHero',
  component: LookupHero,
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3); remove it once fixed.
  parameters: { a11y: { test: 'todo' } },
  /** `-m-6` undoes the preview's padding: the band runs edge to edge. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  args: order,
} satisfies Meta<typeof LookupHero>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use for order tracking at 1440: text left, the form in its own card right. */
export const OrderDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: t.title })).toBeVisible();
    await expectMeasures(canvasElement, 'desktop');
  },
};

/** @summary Use for order tracking on a phone: everything stacked in one card. */
export const OrderMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvasElement }) => expectMeasures(canvasElement, 'mobile'),
};

/** @summary Use for the loyalty lookup at 1440: its icon, words, phone field and helper in the same measures. */
export const LoyaltyDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: loyalty,
  play: async ({ canvasElement }) => expectMeasures(canvasElement, 'desktop'),
};

/** @summary Use for the loyalty lookup on a phone. */
export const LoyaltyMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  args: loyalty,
  play: async ({ canvasElement }) => expectMeasures(canvasElement, 'mobile'),
};

/** @summary Use when a page has a picture for the band; none is drawn yet, so no page passes one. */
export const WithPicture: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { picture: '/images/hero-1.jpg' },
  play: async ({ canvasElement }) => {
    const picture = box(canvasElement, 'lookup-band').querySelector('img')!;
    await expect(picture.getBoundingClientRect().height).toBe(400);
  },
};
