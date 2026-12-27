import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, CurrencyDollar, File06, Mail01, MessageChatSquare, Moon02, Phone, Shield03, ShoppingCart01, Truck02 } from '@untitledui/icons';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { support } from '@/lib/api/resources/support';
import { SUPPORT_HOURS, contactEmail, contactHotline, contactZalo } from '@/lib/support/contact-channels';
import type { Policy } from '@/lib/api/schemas/support';
import { policyPath } from '@/lib/support/policy-path';
import { CardAccordion } from '@/components/commerce/card-accordion';
import { PageContainer } from '@/components/layout/page-container';
import { PageTransition } from '@/components/layout/page-transition';
import { fixedPageMetadata } from '@/lib/seo/page-metadata';

/** A contact line: icon and words, 14px over an 18px icon on a phone, 16px over 20px on desktop. */
const CHANNEL =
  'flex w-fit items-center gap-2 rounded-sm text-body-14 text-primary-5 outline-none focus-visible:ring-2 focus-visible:ring-primary-4 lg:text-body-16 [&_svg]:size-4.5 [&_svg]:shrink-0 lg:[&_svg]:size-5';

/** Each Policy's icon, as the cards of both widths draw it. The hub shows no card for the last two. */
const POLICY_ICON: Record<Policy['name'], typeof File06> = {
  'returns-warranty': ShoppingCart01, shipping: Truck02, payment: CurrencyDollar, privacy: Shield03, membership: Moon02, terms: File06,
  promotions: File06, complaints: File06,
};

export const generateMetadata = fixedPageMetadata({ path: '/support', listed: true, title: (dict) => dict.nav.support });

/**
 * The Support hub (`1330:72364`, phone `1358:27898`), the only FAQ (ADR-0032): a card for each Policy, every question with its
 * answer opening in place, and how to reach a person.
 */
export default async function SupportPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const t = dict.support;
  const [policies, entries] = await Promise.all([support.listHubPolicies(), support.listFaqEntries()]);
  const hotline = contactHotline();
  const email = contactEmail();

  return (
    <PageTransition>
      <PageContainer className="flex flex-col gap-6 pt-6 pb-10 md:px-4 md:pt-6 md:pb-10 lg:gap-20 lg:px-10 lg:pt-14 lg:pb-18">
        <h1 className="text-title-32 text-neutral-1 lg:text-title-64">{dict.nav.support}</h1>

        {policies.length > 0 ? (
          <ul className="grid grid-cols-2 gap-2.75 lg:grid-cols-3 lg:gap-6">
            {policies.map((policy) => {
              const Icon = POLICY_ICON[policy.name];
              return (
                <li key={policy.name}>
                  {/* The title is the Policy's own, "Thành viên Vivimoon", where 1330:72963 writes it lower case: "The Policy's title
                      from the API" (spec #499, Departs from Figma row 3). */}
                  <Link
                    href={policyPath(locale, policy.name)}
                    className="flex h-full flex-col items-center gap-2.5 rounded-2xl border border-neutral-5 bg-white px-3 py-4 outline-none focus-visible:ring-2 focus-visible:ring-primary-4 lg:gap-6 lg:rounded-3xl lg:p-10 lg:shadow-card-1"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-4 text-white lg:size-14 lg:rounded-xl">
                      <Icon aria-hidden className="size-5 lg:size-7" />
                    </span>
                    <span className="flex w-full items-center justify-center gap-2 text-center text-body-14 text-neutral-1 lg:text-body-20">
                      <span className="min-w-0 wrap-break-word">{policy.title[locale]}</span>
                      <ChevronRight aria-hidden className="size-6 shrink-0 max-lg:hidden" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}

        {entries.length > 0 ? (
          <section aria-labelledby="support-faq" className="flex flex-col gap-6">
            <h2 id="support-faq" className="text-title-24 text-neutral-1 lg:text-title-32">{t.faqTitle}</h2>
            <CardAccordion
              variant="club"
              hiddenUntilFound
              items={entries.map((entry) => ({
                id: entry.slug,
                title: entry.question[locale],
                body: (
                  <>
                    {entry.answer[locale].map((paragraph) => <p key={paragraph.id}>{paragraph.text}</p>)}
                    {entry.links.length > 0 ? (
                      <ul aria-label={t.answerLinks} className="flex flex-col gap-1">
                        {entry.links.map((link) => (
                          <li key={link.id}><Link href={`/${locale}${link.href}`}>{link.label[locale]}</Link></li>
                        ))}
                      </ul>
                    ) : null}
                  </>
                ),
              }))}
            />
          </section>
        ) : null}

        <section
          aria-labelledby="support-contact"
          className="flex flex-col gap-3 rounded-2xl bg-primary-1 p-5 lg:flex-row lg:items-start lg:justify-between lg:gap-6 lg:rounded-3xl lg:p-10"
        >
          <div className="flex flex-col gap-3 lg:gap-2">
            <h2 id="support-contact" className="text-title-24 text-neutral-1">{t.contact.title}</h2>
            <p className="text-body-14 text-neutral-2 lg:text-body-16">{fill(t.contact.hours, { hours: SUPPORT_HOURS })}</p>
          </div>
          <ul className="flex shrink-0 flex-col gap-3">
            <li><a href={hotline.href} className={CHANNEL}><Phone aria-hidden />{fill(t.contact.hotline, { number: hotline.value })}</a></li>
            <li><a href={email.href} className={CHANNEL}><Mail01 aria-hidden />{email.value}</a></li>
            {/* Drawn on the phone only. "Opens Zalo, the one address the app has" (Departs from Figma row 16). */}
            <li className="lg:hidden">
              <a href={contactZalo().href} target="_blank" rel="noopener noreferrer" className={CHANNEL}><MessageChatSquare aria-hidden />{t.contact.chat}</a>
            </li>
          </ul>
        </section>
      </PageContainer>
    </PageTransition>
  );
}
