import { notFound } from 'next/navigation';
import { Ticket01 } from '@untitledui/icons';
import { AccountTitle } from '@/components/layout/account-frame';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { formatPrice, toIntlLocale } from '@/lib/utils/format';
import type { Voucher } from '@/lib/api/schemas/cart';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { PageTransition } from '@/components/layout/page-transition';
import { readAccount } from '../read-account';

function discountLabel(v: Voucher, locale: Locale, dict: Dictionary['vouchers']): string {
  if (v.type === 'percent') return `${v.value}% ${dict.off}`;
  if (v.type === 'shipping') return dict.freeShipping;
  return `${formatPrice(v.value, 'VND', locale)} ${dict.off}`;
}

function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(toIntlLocale(locale), { dateStyle: 'medium' }).format(new Date(iso));
}

export default async function VouchersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);

  const vouchers = await readAccount<Voucher[]>('/api/vouchers');
  // Signed out, nothing: the layout shows the empty frame with the pop-up (spec #343).
  if (!vouchers) return null;

  return (
    <PageTransition>
      <div className="flex flex-col gap-4 lg:gap-6">
        <AccountTitle>{dict.vouchers.title}</AccountTitle>

        {vouchers.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Ticket01 />
              </EmptyMedia>
              <EmptyTitle>{dict.vouchers.empty}</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="flex flex-col gap-3">
            {vouchers.map((v) => (
              <li key={v.code}>
                <Card>
                  <CardContent className="flex flex-col gap-2 py-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold tracking-wide">{v.code}</span>
                      <Badge>{discountLabel(v, locale, dict.vouchers)}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{v.description}</p>
                    <div className="flex flex-wrap gap-x-4 text-xs text-muted-foreground">
                      {v.minSpend !== undefined ? (
                        <span>{dict.vouchers.minSpend}: {formatPrice(v.minSpend, 'VND', locale)}</span>
                      ) : null}
                      <span>{dict.vouchers.expires}: {formatDate(v.expiresAt, locale)}</span>
                    </div>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PageTransition>
  );
}
