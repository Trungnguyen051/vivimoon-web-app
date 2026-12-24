import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from '@untitledui/icons';
import { BodyPicture } from '@/components/commerce/body-blocks';
import { PageContainer } from '@/components/layout/page-container';
import { PageTransition } from '@/components/layout/page-transition';
import { TitleBar } from '@/components/layout/title-bar';
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { readPolicy } from '@/lib/support/read-support';

/** What stands above the Policy's loading screen: the breadcrumb, the title and the picture; an unknown Policy is still answered 404 (#587). */
export default async function PolicyLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string; name: string }> }) {
  const { locale, name } = await params;
  if (!isLocale(locale)) notFound();
  const policy = await readPolicy(name);
  if (!policy) notFound();
  const dict = getDictionary(locale);
  const title = policy.title[locale];
  return (
    <>
      <PageTransition>
        {/* The phone draws the title twice, in the bar and above the picture; the second is the H1 at both widths.
            No arrow: the breadcrumb goes back (spec #499, Departs from Figma row 4). */}
        <TitleBar as="p" aria-hidden className="lg:hidden">{title}</TitleBar>
        {/* `data-textless`: no text has arrived, so the loading screen draws none (`PolicyOutline`). */}
        <PageContainer data-textless={policy.body ? undefined : ''} className="peer/policy pt-6 pb-0 md:px-4 md:pt-6 md:pb-0 lg:px-10 lg:pt-4">
          <Breadcrumb aria-label={dict.common.breadcrumb}>
            {/* The phone's crumb is one grey line of text with a "›" (1358:28156), not the kit's icon and black last step. */}
            <BreadcrumbList className="max-lg:gap-0">
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href={`/${locale}/support`} />}>{dict.nav.support}</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator>
                <span className="whitespace-pre lg:hidden">{'  ›  '}</span>
                <ChevronRight className="max-lg:hidden" />
              </BreadcrumbSeparator>
              <BreadcrumbItem><BreadcrumbPage className="max-lg:text-neutral-3">{title}</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <div className="mx-auto mt-4 flex max-w-200 flex-col gap-4 lg:mt-10 lg:gap-8">
            <h1 id="policy-title" className="wrap-break-word text-title-28 text-neutral-1 lg:text-title-48">{title}</h1>
            {/* 343 wide inside the page's padding, not edge to edge (Departs from Figma row 5), with this frame's own corner and centred cut. */}
            {policy.image ? <BodyPicture src={policy.image} alt="" loading="eager" className="max-lg:rounded-xl max-lg:object-center" /> : null}
          </div>
        </PageContainer>
      </PageTransition>
      {children}
    </>
  );
}
