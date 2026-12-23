import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from '@untitledui/icons';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { support } from '@/lib/api/resources/support';
import { BodyBlocks, BodyPicture } from '@/components/commerce/body-blocks';
import { PageContainer } from '@/components/layout/page-container';
import { PageTransition } from '@/components/layout/page-transition';
import { TitleBar } from '@/components/layout/title-bar';
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { pageMetadata } from '@/lib/seo/page-metadata';

type PolicyPageProps = { params: Promise<{ locale: string; name: string }> };

/** The Policy the address names, or the not-found page for an unknown name or locale. */
async function readPolicy({ params }: PolicyPageProps) {
  const { locale, name } = await params;
  if (!isLocale(locale)) notFound();
  const policy = await support.getPolicyByName(name);
  if (!policy) notFound();
  return { locale, policy };
}

export async function generateMetadata(props: PolicyPageProps): Promise<Metadata> {
  const { locale, policy } = await readPolicy(props);
  return pageMetadata({ locale, path: `/support/policies/${policy.name}`, title: policy.title[locale], listed: true });
}

/**
 * One Policy (`1330:72487`, phone `1358:28106`): the breadcrumb back to the Support hub, the title, the picture when there is one,
 * then the text. A Policy whose text has not arrived shows its breadcrumb and title only (spec #499, Departs from Figma row 22).
 */
export default async function PolicyPage(props: PolicyPageProps) {
  const { locale, policy } = await readPolicy(props);
  const dict = getDictionary(locale);
  const title = policy.title[locale];

  return (
    <PageTransition>
      {/* The phone draws the title twice, in the bar and above the picture; the second is the H1 at both widths.
          No arrow: the breadcrumb goes back (spec #499, Departs from Figma row 4). */}
      <TitleBar as="p" aria-hidden className="lg:hidden">{title}</TitleBar>
      {/* `data-footer-flush`: the frames draw the footer straight under the page's own bottom padding. */}
      <PageContainer data-footer-flush className="pt-6 pb-10 md:px-4 md:pt-6 md:pb-10 lg:px-10 lg:pt-4 lg:pb-24">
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
        <article className="mx-auto mt-4 flex max-w-200 flex-col gap-4 lg:mt-10 lg:gap-8">
          <h1 className="wrap-break-word text-title-28 text-neutral-1 lg:text-title-48">{title}</h1>
          {/* 343 wide inside the page's padding, not edge to edge (Departs from Figma row 5), with this frame's own corner and centred cut. */}
          {policy.image ? <BodyPicture src={policy.image} alt="" loading="eager" className="max-lg:rounded-xl max-lg:object-center" /> : null}
          {policy.body ? <BodyBlocks blocks={policy.body[locale]} className="gap-4 text-neutral-2" /> : null}
        </article>
      </PageContainer>
    </PageTransition>
  );
}
