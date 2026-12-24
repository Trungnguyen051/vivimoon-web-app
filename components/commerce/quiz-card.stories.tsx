import type { Decorator, Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, waitFor } from 'storybook/test';
import { quiz } from '@/content/mock/quiz';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { QuizCard } from './quiz-card';

const dict = getDictionary('vi');

/**
 * The quiz card fed by the mock read, at each of its three questions. The section look is Products
 * Home's and the Knowledge list's (desktop `1094:5700`, `1095:15048`, `1095:15129`; mobile in
 * `1122:169`); the grid look is the product list's tile (desktop `1098:71327`, `1098:71346`,
 * `1098:71444`; mobile in `1253:43357`). The third answer is not given here: it leaves the page.
 */
const meta = {
  title: 'Commerce/QuizCard',
  component: QuizCard,
  // The section look opens the product list through the app router.
  parameters: { nextjs: { appDirectory: true } },
  args: { look: 'section', questions: quiz.questions, locale: 'vi', labels: dict.quiz },
} satisfies Meta<typeof QuizCard>;

export default meta;
type Story = StoryObj<typeof meta>;

type Width = 'desktop' | 'mobile';

/** The grid tile as wide as its cell: 328px in the desktop grid, the whole 343px row on a phone. */
const GRID_CELL: Record<Width, Decorator> = {
  desktop: (Story) => <div className="w-82"><Story /></div>,
  mobile: (Story) => <div className="w-full"><Story /></div>,
};

/**
 * A story at one question of one look: earlier questions are answered with their first option, each thrown card landing before
 * the next answer (#574), then the shown question's number and its options are checked.
 */
const step = (look: 'section' | 'grid', n: 1 | 2 | 3, width: Width): Story => ({
  globals: { viewport: { value: width } },
  args: look === 'grid' ? { look, onClose: fn(), onDone: fn() } : { look },
  // Full bleed for the section, as on the page: `-m-6` undoes the preview's padding.
  decorators: [look === 'grid' ? GRID_CELL[width] : (Story) => <div className="-m-6"><Story /></div>],
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    for (const question of quiz.questions.slice(0, n - 1)) {
      await userEvent.click(canvas.getByRole('button', { name: question.options[0].label.vi }));
      await waitFor(() => expect(canvasElement.querySelector('[data-thrown]')).toBeNull(), { timeout: 5000 });
    }
    const question = quiz.questions[n - 1];
    await expect(canvas.getByRole('group', { name: question.prompt.vi })).toHaveTextContent(`0${n}`);
    for (const option of question.options) await expect(canvas.getByRole('button', { name: option.label.vi })).toBeVisible();
    if (look === 'grid') {
      await expect(canvas.getByRole('button', { name: dict.quiz.close })).toBeVisible();
      await expect(args.onDone).not.toHaveBeenCalled();
    }
  },
});

/** @summary The section on desktop at its first question, two cards stacked behind: compare with `1094:5700`. */
export const SectionStep1Desktop: Story = step('section', 1, 'desktop');
/** @summary The section on desktop at the colour question, its options in two columns with their dots: `1095:15048`. */
export const SectionStep2Desktop: Story = step('section', 2, 'desktop');
/** @summary The section on desktop at the last question, nothing stacked behind: `1095:15129`. */
export const SectionStep3Desktop: Story = step('section', 3, 'desktop');
/** @summary The section on a phone at its first question, centred, no eyebrow: compare with the quiz in `1122:169`. */
export const SectionStep1Mobile: Story = step('section', 1, 'mobile');
/** @summary The section on a phone at the colour question (no frame draws it; built from the phone's first question). */
export const SectionStep2Mobile: Story = step('section', 2, 'mobile');
/** @summary The section on a phone at the last question (no frame draws it; built from the phone's first question). */
export const SectionStep3Mobile: Story = step('section', 3, 'mobile');

/** @summary The list's tile on desktop at its first question, with its X: compare with `1098:71327`. */
export const GridStep1Desktop: Story = step('grid', 1, 'desktop');
/** @summary The list's tile on desktop at the colour question, two by two: `1098:71346`. */
export const GridStep2Desktop: Story = step('grid', 2, 'desktop');
/** @summary The list's tile on desktop at the last question: `1098:71444`. */
export const GridStep3Desktop: Story = step('grid', 3, 'desktop');
/** @summary The list's tile on a phone, a whole row wide, at its first question: the quiz card in `1253:43357`. */
export const GridStep1Mobile: Story = step('grid', 1, 'mobile');
/** @summary The list's tile on a phone at the colour question (no frame draws it; built from the desktop step and the phone's first). */
export const GridStep2Mobile: Story = step('grid', 2, 'mobile');
/** @summary The list's tile on a phone at the last question (no frame draws it; built from the desktop step and the phone's first). */
export const GridStep3Mobile: Story = step('grid', 3, 'mobile');
