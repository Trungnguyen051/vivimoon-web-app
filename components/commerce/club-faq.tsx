import type { LoyaltyClub } from '@/lib/api/schemas/loyalty';
import type { Locale } from '@/lib/i18n/config';
import { PageContainer } from '@/components/layout/page-container';
import { CardAccordion } from './card-accordion';

/**
 * "FAQ – Câu hỏi thường gặp" on the Loyalty Lookup page (`1007:3155`, phone `1139:12041`): the member club's questions, all
 * closed at first. Renders nothing with no question. For the questions of one lens use `BeginnerFaq`.
 *
 * @summary The member club's questions and answers, all closed at first.
 */
export function ClubFaq({ title, entries, locale }: {
  /** The section's heading, already in the page's language. */
  title: string;
  /** The club read's questions, in the order shown. */
  entries: LoyaltyClub['faq'];
  locale: Locale;
}) {
  if (entries.length === 0) return null;

  return (
    <section aria-labelledby="club-faq" className="bg-white pt-8 pb-10 lg:py-20">
      <PageContainer className="py-0 md:py-0">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-2 lg:gap-7">
          {/* Desktop writes it in the body font, #111, which has no token. */}
          <h2 id="club-faq" className="text-center text-title-20 text-neutral-1 lg:text-body-28 lg:text-[#111]">{title}</h2>
          <CardAccordion variant="club" items={entries.map((entry) => ({ id: entry.id, title: entry.question[locale], body: entry.answer[locale] }))} />
        </div>
      </PageContainer>
    </section>
  );
}
