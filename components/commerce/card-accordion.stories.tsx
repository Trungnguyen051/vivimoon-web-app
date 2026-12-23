import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { products } from '@/content/mock';
import { CardAccordion } from './card-accordion';

/** A lens from the mock read that carries questions: short titles and plain-text bodies. */
const faq = products.find((p) => p.faq?.length)!.faq!;
const items = faq.map((e) => ({ id: e.id, title: e.question.vi, body: e.answer.vi }));

/** Tabs to the first card: the focus ring shows and the arrow stays where it was. Ends without focus, as the cards are drawn. */
const arrowStaysOnFocus = async (trigger: HTMLElement) => {
  const arrow = [...trigger.querySelectorAll('svg')].find((icon) => icon.getBoundingClientRect().width > 0)!;
  const place = () => {
    const [box, icon] = [trigger.getBoundingClientRect(), arrow.getBoundingClientRect()];
    return { left: icon.left - box.left, top: icon.top - box.top, height: box.height };
  };
  const before = place();
  await userEvent.tab();
  await expect(trigger).toHaveFocus();
  await waitFor(() => expect(getComputedStyle(trigger).boxShadow).toContain('0px 0px 0px 3px'));
  await expect(place()).toEqual(before);
  trigger.blur();
};

/** The kit's FAQ cards (`891:219`): the product page's, desktop `1095:27938`, mobile `1129:4077` and `1129:4055`, and the member club's, `1007:3155`. */
const meta = {
  title: 'Commerce/CardAccordion',
  component: CardAccordion,
  args: { items },
  play: async ({ canvas }) => {
    await expect(items.map((item) => canvas.getByRole('button', { name: item.title }).getAttribute('aria-expanded')))
      .toEqual(['true', ...items.slice(1).map(() => 'false')]);
    await arrowStaysOnFocus(canvas.getByRole('button', { name: items[0].title }));
  },
} satisfies Meta<typeof CardAccordion>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check the desktop cards against `1095:27938`: 20px titles, 18px bodies, the open card outlined dark. */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } } };

/** @summary Use to check the phone cards against `1129:4077`: 18px titles, 14px bodies, the toggle in its grey circle. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } } };

/** @summary Use for the member club's cards at 1440 (`1007:3155`): all closed, 16px titles in 66px cards. On a phone they look as the product page's do. */
export const ClubDesktop: Story = {
  args: { variant: 'club' },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    const titles = items.map((item) => canvas.getByRole('button', { name: item.title }));
    await expect(titles.map((title) => title.getAttribute('aria-expanded'))).toEqual(items.map(() => 'false'));
    await expect(titles[0].closest('[data-slot=accordion-item]')!.getBoundingClientRect().height).toBe(66);
    await arrowStaysOnFocus(titles[0]);
  },
};
