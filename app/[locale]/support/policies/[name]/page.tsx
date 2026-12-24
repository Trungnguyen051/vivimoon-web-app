import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';
import { readPolicy } from '@/lib/support/read-support';
import { BodyBlocks } from '@/components/commerce/body-blocks';
import { Arrive } from '@/components/layout/arrive';
import { PageContainer } from '@/components/layout/page-container';
import { PageTop } from '@/components/layout/page-top';
import { PageTransition } from '@/components/layout/page-transition';
import { pageMetadata, titleFromRead } from '@/lib/seo/page-metadata';

type PolicyPageProps = { params: Promise<{ locale: string; name: string }> };

/** The Policy the address names, or the not-found page for an unknown name or locale. */
async function askedPolicy({ params }: PolicyPageProps) {
  const { locale, name } = await params;
  if (!isLocale(locale)) notFound();
  const policy = await readPolicy(name);
  if (!policy) notFound();
  return { locale, policy };
}

export const generateMetadata = titleFromRead(async (props: PolicyPageProps) => {
  const { locale, policy } = await askedPolicy(props);
  return pageMetadata({ locale, path: `/support/policies/${policy.name}`, title: policy.title[locale], listed: true });
});

/**
 * One Policy (`1330:72487`, phone `1358:28106`): under the layout's breadcrumb, title and picture, the text. A Policy whose text has not arrived shows its breadcrumb and title only (spec #499, Departs from Figma row 22).
 */
export default async function PolicyPage(props: PolicyPageProps) {
  const { locale, policy } = await askedPolicy(props);

  return (
    <PageTransition>
      <Arrive />
      <PageTop />
      <PageContainer className="pt-4 pb-10 md:px-4 md:pt-4 md:pb-10 lg:px-10 lg:pt-8 lg:pb-24">
        {policy.body ? (
          <article aria-labelledby="policy-title" className="mx-auto max-w-200">
            <BodyBlocks blocks={policy.body[locale]} className="gap-4 text-neutral-2" />
          </article>
        ) : null}
      </PageContainer>
    </PageTransition>
  );
}
