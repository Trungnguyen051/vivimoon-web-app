import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { products } from '@/content/mock';
import { CardAccordion } from './card-accordion';

/** A lens from the mock read that carries questions: short titles and plain-text bodies. */
const faq = products.find((p) => p.faq?.length)!.faq!;
const items = faq.map((e, i) => ({ id: String(i), title: e.question.vi, body: e.answer.vi }));

/** The product page's card accordion: desktop `1095:27938`, mobile `1129:4077` and `1129:4055`. */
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
