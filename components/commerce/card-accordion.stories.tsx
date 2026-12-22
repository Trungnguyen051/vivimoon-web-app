import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { products } from '@/content/mock';
import { CardAccordion } from './card-accordion';

/** A lens from the mock read that carries questions: short titles and plain-text bodies. */
const faq = products.find((p) => p.faq?.length)!.faq!;
const items = faq.map((e) => ({ id: e.id, title: e.question.vi, body: e.answer.vi }));

/** The kit's FAQ cards (`891:219`): the product page's, desktop `1095:27938`, mobile `1129:4077` and `1129:4055`, and the member club's, `1007:3155`. */
const meta = {
  title: 'Commerce/CardAccordion',
  component: CardAccordion,
  args: { items },
  play: async ({ canvas }) => {
    await expect(items.map((item) => canvas.getByRole('button', { name: item.title }).getAttribute('aria-expanded')))
      .toEqual(['true', ...items.slice(1).map(() => 'false')]);
  },
} satisfies Meta<typeof CardAccordion>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check the desktop cards against `1095:27938`: 20px titles, 18px bodies, the open card outlined dark. */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } } };

/** @summary Use to check the phone cards against `1129:4077`: 18px titles, 14px bodies, the toggle in its grey circle. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } } };

/** @summary Use for the member club's cards at 1440 (`1007:3155`): `closed` and `compact`, 16px titles in 66px cards. On a phone `compact` changes nothing. */
export const ClosedCompactDesktop: Story = {
  args: { closed: true, compact: true },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    const titles = items.map((item) => canvas.getByRole('button', { name: item.title }));
    await expect(titles.map((title) => title.getAttribute('aria-expanded'))).toEqual(items.map(() => 'false'));
    await expect(titles[0].closest('[data-slot=accordion-item]')!.getBoundingClientRect().height).toBe(66);
  },
};
