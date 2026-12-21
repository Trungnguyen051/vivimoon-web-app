'use client';
import Link from 'next/link';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import type { Locale } from '@/lib/i18n/config';
import type { HistoryLine } from './history-lines';
import { useBuyAgain } from './use-buy-again';

/** Under an order: "Mua lại" for anyone; the way back to order history only for a signed-in member. */
export function OrderActions({ lines, locale, dict, signedIn }: {
  lines: HistoryLine[]; locale: Locale; signedIn: boolean;
  // Only these strings cross to the client, not the whole dictionary.
  dict: { backToOrders: string; buyAgain: string; leftOut: { one: string; other: string } };
}) {
  const buyAgain = useBuyAgain(lines, locale, dict.leftOut);

  return (
    <div className="flex gap-3">
      {signedIn ? (
        <Link href={`/${locale}/account/orders`} className={cn(buttonVariants({ variant: 'outline' }), 'h-11 flex-1 rounded-none border-foreground')}>
          {dict.backToOrders}
        </Link>
      ) : null}
      <Button onClick={buyAgain} className="h-11 flex-1 rounded-none">{dict.buyAgain}</Button>
    </div>
  );
}
