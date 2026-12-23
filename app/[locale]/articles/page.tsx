import { notFound } from 'next/navigation';
import { BookOpen01 } from '@untitledui/icons';
import { ArticleCard } from '@/components/commerce/article-card';
import { ArticleSort } from '@/components/commerce/article-sort';
import { KnowledgeArticleRow } from '@/components/commerce/knowledge-article-row';
import { LeadArticle } from '@/components/commerce/lead-article';
import { MakeupLooks } from '@/components/commerce/makeup-looks';
import { NewsletterSignup } from '@/components/commerce/newsletter-signup';
import { PageNumbers } from '@/components/commerce/page-numbers';
import { QuizCard } from '@/components/commerce/quiz-card';
import { QuizCta } from '@/components/commerce/quiz-cta';
import { ReadingThemeChips } from '@/components/commerce/reading-theme-chips';
import { SearchForm } from '@/components/commerce/search-form';
import { PageContainer } from '@/components/layout/page-container';
import { PageTransition } from '@/components/layout/page-transition';
import { buttonVariants } from '@/components/ui/button';
import { discovery } from '@/lib/api/resources/discovery';
import { editorial } from '@/lib/api/resources/editorial';
import { readingThemeSchema } from '@/lib/api/schemas/editorial';
import { articleListHref, articleListPath, CARDS_PER_PAGE, readArticleList, ROWS_PER_STEP } from '@/lib/editorial/list-url';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { ShowMore } from './show-more';
import { fixedPageMetadata } from '@/lib/seo/page-metadata';

export const generateMetadata = fixedPageMetadata({ path: '/articles', listed: true, title: (dict) => dict.articles.title });

/**
 * The Knowledge list, each width from its own frame (desktop `1088:1371`, phone `1141:12505`; ADR-0032). One address holds
 * both (`lib/editorial/list-url.ts`), and the server does not know the width: it renders desktop's page of cards and a
 * phone's rows, and CSS shows one. `display: none` keeps the other from screen readers and the Tab key too.
 */
export default async function ArticlesPage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const t = dict.articles;

  const asked = readArticleList(query);
  const { theme, q, sort, shown } = asked;
  const narrowed = Boolean(theme || q);
  const read = (start: number, size: number) => editorial.listArticles({ readingTheme: theme, q, sort, start, size });
  const cardsOn = (n: number) => read((n - 1) * CARDS_PER_PAGE, CARDS_PER_PAGE);

  const [firstRead, { featured, articles: rows, total }, looks, quiz] = await Promise.all([
    cardsOn(asked.page),
    read(0, shown),
    editorial.listMakeupLooks(),
    discovery.getQuizDefinition(),
  ]);
  // A page past the end is answered with the last one, as the product list and Search do.
  const pageCount = Math.max(1, Math.ceil(total / CARDS_PER_PAGE));
  const page = Math.min(asked.page, pageCount);
  const { articles: cards } = page === asked.page ? firstRead : await cardsOn(page);

  return (
    <PageTransition>
      {/* `data-footer-flush`: both frames draw the footer straight under the last band. `scroll-mt-32`: a page number lands at the
          top, clear of the promo bar and the header. */}
      <div data-footer-flush className="scroll-mt-32">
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

        {featured ? (
          <PageContainer className="pt-4 pb-8 md:pt-4 md:pb-8 lg:pt-14 lg:pb-18 xl:px-30">
            <LeadArticle article={featured} locale={locale} dict={dict} />
          </PageContainer>
        ) : null}

        {/* A phone's results come right under its chips (spec #499, Departs from Figma row 24). */}
        {looks.length > 0 ? (
          <div className={narrowed ? 'max-lg:hidden' : undefined}>
            <MakeupLooks
              looks={looks.map(({ id, title, image, video, lensName, productSlug }) => ({
                id, title: title[locale], image, video, lensName, href: `/${locale}/product/${productSlug}`,
              }))}
              allHref={`${articleListPath(locale)}/makeup-looks`}
              dict={t.makeupLooks}
            />
          </div>
        ) : null}

        {total > 0 ? (
          <PageContainer className="py-8 md:py-8 lg:pt-18 lg:pb-20">
            <section className="flex flex-col gap-4 lg:gap-10">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-title-20 text-neutral-1 lg:text-title-48">{t.listTitle}</h2>
                <div className="lg:hidden">
                  <ArticleSort
                    sort={sort}
                    hrefs={{ newest: articleListHref(locale, { theme, q }), oldest: articleListHref(locale, { theme, q, sort: 'oldest' }) }}
                    dict={dict}
                  />
                </div>
              </div>

              <ul className="grid grid-cols-3 gap-6 max-lg:hidden">
                {cards.map((article) => (
                  <li key={article.slug}><ArticleCard article={article} locale={locale} readingTime={t.readingTime} /></li>
                ))}
              </ul>
              <PageNumbers
                page={page}
                pageCount={pageCount}
                hrefFor={(n) => articleListHref(locale, { ...asked, page: n })}
                dict={dict}
                className="justify-start max-lg:hidden"
              />

              <ul className="flex flex-col divide-y divide-neutral-5 lg:hidden">
                {rows.map((article) => (
                  <li key={article.slug} className="py-4 first:pt-0 last:pb-0">
                    <KnowledgeArticleRow article={article} locale={locale} dict={dict} />
                  </li>
                ))}
              </ul>
              {/* Gone once every row is there (spec #499, Departs from Figma row 19). */}
              <ShowMore
                href={rows.length < total ? articleListHref(locale, { ...asked, shown: shown + ROWS_PER_STEP }) : undefined}
                className={buttonVariants({ variant: 'outline', className: 'mt-2 h-9 self-center lg:hidden' })}
              >
                {t.showMore}
              </ShowMore>
            </section>
          </PageContainer>
        ) : narrowed ? (
          // Not drawn at either width: the words Search uses (spec #499, Departs from Figma row 20).
          <PageContainer className="py-8 text-center text-body-14 text-neutral-2 md:py-8">{dict.search.empty.title.blog}</PageContainer>
        ) : null}

        <div className="max-lg:hidden">
          <QuizCard look="section" questions={quiz.questions} locale={locale} labels={dict.quiz} />
        </div>
        <PageContainer className="pt-0 pb-8 md:pt-0 md:pb-8 lg:hidden">
          <QuizCta count={quiz.questions.length} locale={locale} dict={dict} />
        </PageContainer>
        <div className="lg:hidden">
          <NewsletterSignup dict={dict.newsletter} />
        </div>
      </div>
    </PageTransition>
  );
}
