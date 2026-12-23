import { buttonVariants } from '@/components/ui/button';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { ListingQuizLink } from './quiz-card';

/**
 * A phone's way from the Knowledge list to the quiz (`1141:12701`): a title, a line and "Làm quiz chọn lens", a link to the
 * product list, where the quiz is a card among the lenses, also for a shopper who closed or answered it before in the visit. To
 * ask the questions in place, as desktop does, use `QuizCard`.
 *
 * @summary The quiz card with one button, which opens the product list.
 */
export function QuizCta({ count, locale, dict }: {
  /** How many questions the quiz asks. */
  count: number;
  locale: Locale;
  dict: Pick<Dictionary, 'articles'>;
}) {
  const t = dict.articles.quizCta;
  return (
    <section className="flex flex-col items-start gap-2 rounded-2xl bg-primary-5 p-5">
      <h2 className="text-title-20 text-wrap text-white">{t.title}</h2>
      <p className="text-body-14 text-primary-2">{fill(t.body, { count })}</p>
      <ListingQuizLink locale={locale} className={buttonVariants({ tone: 'white', className: 'mt-1' })}>{t.button}</ListingQuizLink>
    </section>
  );
}
