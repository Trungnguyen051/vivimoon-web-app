'use client';
import Link from 'next/link';
import { homePath } from '@/lib/i18n/config';
import { useBoundaryStrings } from '@/components/layout/boundary-strings';
import { PageContainer } from '@/components/layout/page-container';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';

/**
 * The 404 for anything under a valid locale, rendered inside the locale layout so
 * the header and footer stay around a shopper who mistyped — they can carry on
 * browsing instead of reaching for the back button.
 *
 * A client component on purpose. `not-found` receives no `params`, so the locale
 * and strings come from the locale layout through context rather than from the
 * dictionaries module, which would ship every locale to the browser.
 */
export default function LocaleNotFound() {
  // An invalid locale never reaches here — the layout rejects it before this
  // renders, and that 404 comes from the root boundary instead.
  const { locale, notFound } = useBoundaryStrings();

  return (
    <PageContainer className="pb-34 md:pb-38">
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-6 py-20 text-center">
        <p className="text-6xl font-semibold tracking-tight">404</p>
        <h1 className="text-2xl font-semibold tracking-tight">{notFound.title}</h1>
        <p className="text-muted-foreground">{notFound.body}</p>
        <Link href={homePath(locale)} className={cn(buttonVariants())}>
          {notFound.back}
        </Link>
      </div>
    </PageContainer>
  );
}
