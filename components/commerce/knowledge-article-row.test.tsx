import { describe, it, expect } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { articles } from '@/content/mock';
import { readingThemeSchema, type ReadingTheme } from '@/lib/api/schemas/editorial';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { KnowledgeArticleRow } from './knowledge-article-row';

/** The first four as drawn (`1141:12505`, `1141:12809`), the last two as spec #499 names them. */
const LABELS: Record<ReadingTheme, string> = {
  beginner: 'Người mới', comfort: 'Độ êm', occasion: 'Theo dịp', care: 'Chăm sóc', natural: 'Lens tự nhiên', makeup: 'Makeup look',
};
const [article] = articles;

describe('KnowledgeArticleRow', () => {
  it('names each Reading Theme by its short label, a different one for each in every locale', () => {
    for (const locale of locales) {
      const dict = getDictionary(locale);
      const shown = readingThemeSchema.options.map((readingTheme) => {
        render(<KnowledgeArticleRow article={{ ...article, readingTheme }} locale={locale} dict={dict} />);
        const label = screen.getByRole('link').children[1].firstElementChild!.textContent!;
        cleanup();
        return label;
      });
      expect(new Set(shown).size, locale).toBe(readingThemeSchema.options.length);
      if (locale === 'vi') expect(shown).toEqual(readingThemeSchema.options.map((theme) => LABELS[theme]));
    }
  });

  it.each([['vi', 'Lens tự nhiên', '1 phút đọc'], ['en', 'Natural lenses', '1 min read']] as const)(
    'is one link to the Article: label, title, then author, Reading Time and date (%s)',
    (locale, label, time) => {
      render(<KnowledgeArticleRow article={article} locale={locale} dict={getDictionary(locale)} />);
      const link = screen.getByRole('link');
      expect(link).toHaveAttribute('href', `/${locale}/articles/${article.slug}`);
      expect([...link.children[1].children].map((el) => el.textContent))
        .toEqual([label, article.title[locale], `${article.author} · ${time} · 18/11/2026`]);
    },
  );
});
