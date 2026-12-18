import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { SignInForm } from './sign-in-form';
import { PageTransition } from '@/components/layout/page-transition';

export default async function SignInPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <PageTransition>
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold uppercase tracking-tight">{dict.auth.signInTitle}</h1>
          <p className="text-sm text-muted-foreground">{dict.auth.signInSubtitle}</p>
        </div>
        {/* useSearchParams() in SignInForm needs a Suspense boundary for static prerendering. */}
        <Suspense>
          <SignInForm locale={locale} dict={dict.auth} />
        </Suspense>
      </div>
    </PageTransition>
  );
}
