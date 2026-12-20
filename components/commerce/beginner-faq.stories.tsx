import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { BeginnerFaq } from './beginner-faq';

/** A lens from the mock read that carries questions. */
const faq = products.find((p) => p.faq?.length)!.faq!;
const entries = faq.map((e) => ({ id: e.id, question: e.question.vi, answer: e.answer.vi }));

/** "Lens này có êm không?" (spec #384): desktop `1095:27938` (under the returns banner), mobile `1129:4077`. */
const meta = {
  title: 'Commerce/BeginnerFaq',
  component: BeginnerFaq,
  args: { title: getDictionary('vi').pdp.faq.title, entries },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: entries[0].question })).toHaveAttribute('aria-expanded', 'true');
    await expect(canvas.getByText(entries[0].answer)).toBeVisible();
    await expect(canvas.queryByRole('link')).toBeNull();
  },
} satisfies Meta<typeof BeginnerFaq>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check desktop against `1095:27938`: the cards at 20px with no heading shown, the first open. */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } } };

/** @summary Use to check a phone against `1129:4077`: the heading over the cards at 18px, the first open. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } } };

/** @summary Use to check that opening another question closes the first: one answer shows at a time. */
export const AnotherQuestionOpened: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas, userEvent }) => {
    const [first, second] = entries.map((e) => canvas.getByRole('button', { name: e.question }));
    await userEvent.click(second);
    await expect(canvas.getByText(entries[1].answer)).toBeVisible();
    await expect(first).toHaveAttribute('aria-expanded', 'false');
  },
};
