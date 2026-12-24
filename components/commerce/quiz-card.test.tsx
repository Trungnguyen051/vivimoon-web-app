import { describe, it, expect, vi, beforeEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QuizCard } from './quiz-card';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { quiz } from '@/content/mock/quiz';
import { filtersHref } from '@/lib/products/listing-url';
import { fill } from '@/lib/i18n/fill';

const push = vi.fn();
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
}));

const LOOKS = ['section', 'grid'] as const;

describe('QuizCard (spec #365)', () => {
  beforeEach(() => {
    cleanup();
    push.mockClear();
  });

  describe.each(locales)('in %s', (locale) => {
    const labels = getDictionary(locale).quiz;

    it.each(LOOKS)('the %s look numbers each question 01 to 03, its options buttons, and an answer moves on', async (look) => {
      const user = userEvent.setup();
      render(<QuizCard look={look} questions={quiz.questions} locale={locale} labels={labels} />);
      for (const [i, question] of quiz.questions.entries()) {
        const step = screen.getByRole('group', { name: question.prompt[locale] });
        expect(step).toHaveTextContent(`0${i + 1}`);
        const buttons = question.options.map((o) => screen.getByRole('button', { name: o.label[locale] }));
        expect(buttons).toHaveLength(question.options.length);
        if (i < quiz.questions.length - 1) {
          await user.click(buttons[0]);
          expect(screen.getByRole('group', { name: quiz.questions[i + 1].prompt[locale] })).toHaveFocus();
        }
      }
    });

    it.each(LOOKS)('the %s look writes the intro its frames write, on each width', (look) => {
      render(<QuizCard look={look} questions={quiz.questions} locale={locale} labels={labels} />);
      expect(screen.getByRole('heading', { level: 2, name: labels.title })).toBeInTheDocument();
      // The count is the read's: three questions, written as the frames write it ("3 câu hỏi").
      const count = { count: quiz.questions.length };
      const desktop = fill(look === 'section' ? labels.intro.section : labels.intro.card, count);
      expect(screen.getByText(fill(labels.intro.mobile, count))).toBeInTheDocument();
      expect(screen.getByText(desktop)).toBeInTheDocument();
      if (locale === 'vi') expect(desktop).toContain('3 câu hỏi');
      // The eyebrow is the desktop section's alone.
      expect(screen.queryAllByText(labels.eyebrow)).toHaveLength(look === 'section' ? 1 : 0);
    });

    it('opens the product list with every answer’s filters on, from outside the list', async () => {
      const user = userEvent.setup();
      render(<QuizCard look="section" questions={quiz.questions} locale={locale} labels={labels} />);
      const picks = [quiz.questions[0].options[1], quiz.questions[1].options[0], quiz.questions[2].options[0]];
      for (const option of picks) await user.click(screen.getByRole('button', { name: option.label[locale] }));
      expect(push).toHaveBeenCalledWith(filtersHref(locale, picks.flatMap((o) => o.filters)));
      expect(push.mock.lastCall![0]).toBe(`/${locale}/collection/all-lenses?color=brown%2Cblack&replacement=daily`);
    });
  });

  it('takes no focus as it arrives', () => {
    render(<QuizCard look="grid" questions={quiz.questions} locale="vi" labels={getDictionary('vi').quiz} />);
    expect(document.body).toHaveFocus();
  });

  it('hands the filters to onDone instead of navigating, and starts again at its first question', async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();
    render(<QuizCard look="grid" questions={quiz.questions} locale="vi" labels={getDictionary('vi').quiz} onDone={onDone} />);
    for (const question of quiz.questions) await user.click(screen.getByRole('button', { name: question.options.at(-1)!.label.vi }));
    expect(onDone).toHaveBeenCalledWith([{ group: 'color', option: 'clear' }, { group: 'replacement', option: 'monthly' }]);
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole('group', { name: quiz.questions[0].prompt.vi })).toHaveFocus();
    expect([document.cookie, sessionStorage.length, localStorage.length]).toEqual(['', 0, 0]);
  });

  it('draws the X only when the card can be closed', async () => {
    const user = userEvent.setup();
    const labels = getDictionary('vi').quiz;
    const onClose = vi.fn();
    render(<QuizCard look="grid" questions={quiz.questions} locale="vi" labels={labels} />);
    expect(screen.queryByRole('button', { name: labels.close })).not.toBeInTheDocument();
    cleanup();
    render(<QuizCard look="grid" questions={quiz.questions} locale="vi" labels={labels} onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: labels.close }));
    expect(onClose).toHaveBeenCalled();
  });

  it('draws the colour dots in the section look only', () => {
    const tone = quiz.questions[1];
    const dots = (look: 'section' | 'grid') => {
      cleanup();
      const { container } = render(<QuizCard look={look} questions={[tone, tone, tone]} locale="vi" labels={getDictionary('vi').quiz} />);
      return container.querySelectorAll('button span[aria-hidden]').length;
    };
    expect(dots('section')).toBe(tone.options.flatMap((o) => o.swatches ?? []).length);
    expect(dots('grid')).toBe(0);
  });
});
