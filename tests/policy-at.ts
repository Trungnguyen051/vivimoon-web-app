import PolicyLayout from '@/app/[locale]/support/policies/[name]/layout';
import PolicyPageAlone from '@/app/[locale]/support/policies/[name]/page';
import { pathSegments } from './route-tree';
import { inLayout } from './in-layout';

const PolicyPage = inLayout(PolicyLayout, PolicyPageAlone);

/** Follows a link to a Policy page and returns the page it opens. Throws for any other address, and for a name no Policy has. */
export async function policyAt(href: string) {
  const [locale, section, kind, name, ...rest] = pathSegments(href, { stripLocale: false });
  if (section !== 'support' || kind !== 'policies' || rest.length > 0) throw new Error(`not a Policy page: ${href}`);
  return PolicyPage({ params: Promise.resolve({ locale, name }) });
}
