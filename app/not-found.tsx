import Link from 'next/link';
import { defaultLocale, homePath } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import { SiteDocument } from './site-document';

/**
 * The last-resort 404: an address whose first part is not a language, and whose file the proxy lets through
 * (`/images/missing.jpg`). The root layout itself rejected it, so there is no layout above this page and no language to build
 * the header and footer from: it draws the document itself, in the default language.
 *
 * Everything under a language is answered by `[locale]/not-found.tsx`, which keeps the storefront around it, and so is a
 * missing file at the top (`/x.png`, the rewrite in `next.config.ts`).
 */
export default function RootNotFound() {
  const dict = getDictionary(defaultLocale);

  return (
    <SiteDocument locale={defaultLocale}>
      <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 py-20 text-center">
        <p className="text-6xl font-semibold tracking-tight">404</p>
        <h1 className="text-2xl font-semibold tracking-tight">{dict.notFound.title}</h1>
        <p className="max-w-md text-muted-foreground">{dict.notFound.body}</p>
        <Link href={homePath(defaultLocale)} className={cn(buttonVariants())}>
          {dict.notFound.back}
        </Link>
      </main>
    </SiteDocument>
  );
}
