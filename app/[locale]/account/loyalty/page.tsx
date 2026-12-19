import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Gift } from 'lucide-react';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { Card, CardContent } from '@/components/ui/card';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { toIntlLocale } from '@/lib/utils/format';
import type { LoyaltyBalance } from '@/lib/api/schemas/loyalty';
import { PageContainer } from '@/components/layout/page-container';
import { PageTransition } from '@/components/layout/page-transition';
import { readAccount } from '../read-account';
import { AnnounceTierUp } from '@/features/loyalty/read-loyalty';

function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(toIntlLocale(locale), { dateStyle: 'medium' }).format(new Date(iso));
}

export default async function LoyaltyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);

  const loyalty = await readAccount<LoyaltyBalance>('/api/loyalty');
  // Signed out, nothing: the layout shows the empty frame with the pop-up (spec #343).
  if (!loyalty) return null;
  const { balance, history, member } = loyalty;

  return (
    <PageTransition>
      {/* This read spent any pending tier-up notice, so the page announces it, as every loyalty read does (#350). */}
      <AnnounceTierUp dict={{ accountMenu: { tierUp: dict.accountMenu.tierUp }, tiers: dict.tiers }} tier={member.tierUp} />
      <PageContainer>
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-12">
          <h1 className="text-3xl font-semibold tracking-tight">{dict.loyalty.title}</h1>

          <Card>
            <CardContent className="flex flex-col items-center gap-1 py-8">
              <span className="text-sm text-muted-foreground">{dict.loyalty.balance}</span>
              <span className="text-4xl font-semibold tracking-tight">{balance}</span>
            </CardContent>
          </Card>

          <h2 className="text-lg font-medium">{dict.loyalty.historyTitle}</h2>
          {history.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Gift />
                </EmptyMedia>
                <EmptyTitle>{dict.loyalty.empty}</EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : (
            <ul className="flex flex-col gap-3">
              {history.map((entry) => (
                <li key={entry.id}>
                  <Card>
                    <CardContent className="flex items-center justify-between gap-4 py-4">
                      <div className="flex flex-col gap-1">
                        <span className="font-medium">{entry.description}</span>
                        <span className="text-sm text-muted-foreground">{formatDate(entry.createdAt, locale)}</span>
                      </div>
                      <span className={entry.points > 0 ? 'font-medium text-primary' : 'font-medium'}>{entry.points > 0 ? '+' : ''}{entry.points}</span>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>
          )}

          <Link href={`/${locale}/account`} className="text-sm text-muted-foreground underline underline-offset-4">
            {dict.account.title}
          </Link>
        </div>
      </PageContainer>
    </PageTransition>
  );
}
