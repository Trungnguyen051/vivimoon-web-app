import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { quiz } from '@/content/mock/quiz';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { productListPath } from '@/lib/products/listing-url';
import { QuizCta } from './quiz-cta';

const dict = getDictionary('vi');

/** The quiz button card of a phone's Knowledge list (`1141:12701`). No desktop story: desktop asks the questions in place, with `QuizCard`. */
const meta = {
  title: 'Knowledge/QuizCta',
  component: QuizCta,
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, nextjs: { appDirectory: true } },
  globals: { viewport: { value: 'mobile' } },
  /** The width a phone's 16px gutters leave. */
  decorators: [(Story) => <div className="-mx-2 w-[343px] max-w-[calc(100vw-2rem)]"><Story /></div>],
  args: { count: quiz.questions.length, locale: 'vi', dict },
} satisfies Meta<typeof QuizCta>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Between a phone's Article list and the newsletter form.
 * @summary The card with its button, which opens the product list.
 */
export const Mobile: Story = {
  play: async ({ canvas }) => {
    const title = canvas.getByRole('heading', { level: 2 });
    await expect(title).toHaveStyle({ color: 'rgb(255, 255, 255)', fontSize: '20px' });
    await expect(title.closest('section')).toHaveStyle({ backgroundColor: 'rgb(107, 79, 29)', borderRadius: '16px', padding: '20px' });
    await expect(canvas.getByText(/3 câu hỏi/)).toHaveStyle({ color: 'rgb(238, 228, 209)', fontSize: '14px' });
    const button = canvas.getByRole('link', { name: dict.articles.quizCta.button });
    await expect(button).toHaveAttribute('href', productListPath('vi'));
    await expect(button).toHaveStyle({ color: 'rgb(153, 126, 79)', backgroundColor: 'rgb(255, 255, 255)', height: '32px', fontSize: '14px' });
  },
};
