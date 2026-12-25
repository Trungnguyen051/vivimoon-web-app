'use client';
import type { ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { BookOpen01 } from '@untitledui/icons';
import { ReadingThemeChips } from '@/components/commerce/reading-theme-chips';
import { SearchForm } from '@/components/commerce/search-form';
import { PageContainer } from '@/components/layout/page-container';
import { readingThemeSchema } from '@/lib/api/schemas/editorial';
import { articleListHref, articleListPath, readArticleList } from '@/lib/editorial/list-url';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { paramsOf } from '@/lib/utils/search-params';

/** The Knowledge list's head and its Lead Article, gone while a Reading Theme or a search narrows the list. In the browser, because a layout is not given the query. */
export function ListHead({ locale, t, lead }: { locale: Locale; t: Dictionary['articles']; lead: ReactNode }) {
  const { theme, q, sort } = readArticleList(paramsOf(useSearchParams()));
  return (
    <>
      {/* A phone's head (`1141:12532`). No breadcrumb: the frame's is the product list's, left over (spec #499, Departs from Figma
          row 1). Desktop draws none of it; the title stays there for screen readers. */}
      <PageContainer className="flex flex-col gap-3 pt-2 pb-4 md:pt-2 md:pb-4 lg:gap-0 lg:p-0">
        <p className="flex items-center gap-1.5 text-body-12 text-primary-4 lg:hidden">
          <BookOpen01 aria-hidden className="size-4" />
          {t.eyebrow}
        </p>
        <h1 className="text-title-20 text-neutral-1 lg:sr-only">{t.title}</h1>
        <p className="text-body-14 text-wrap text-neutral-2 lg:hidden">{t.subtitle}</p>
        {/* Keyed on what narrows and orders the list: the menu, a chip or the sort, which load no page, fill the box with the
            address's words again, and words typed but not sent go. */}
        <SearchForm
          key={articleListHref(locale, { theme, q, sort })}
          action={articleListPath(locale)}
          label={t.searchLabel}
          placeholder={t.searchPlaceholder}
          defaultValue={q}
          className="lg:hidden"
        >
          {theme ? <input type="hidden" name="theme" value={theme} /> : null}
          {sort !== 'newest' ? <input type="hidden" name="sort" value={sort} /> : null}
        </SearchForm>
      </PageContainer>

      <PageContainer className="py-0 md:py-0 lg:hidden">
        <ReadingThemeChips
          label={t.filterLabel}
          chips={[
            { id: 'all', label: t.allThemes, href: articleListHref(locale, { q, sort }), active: !theme },
            ...readingThemeSchema.options.map((id) => ({
              id, label: t.readingThemes[id], href: articleListHref(locale, { theme: id, q, sort }), active: theme === id,
            })),
          ]}
        />
      </PageContainer>

      {theme || q ? null : lead}
    </>
  );
}
