import { EmptyTitledOutline } from '@/components/commerce/reading-outlines';
import { PageTop } from '@/components/layout/page-top';
import { PageTransition } from '@/components/layout/page-transition';

export default function Loading() {
  return (
    <PageTransition>
      <PageTop />
      <EmptyTitledOutline isLong />
    </PageTransition>
  );
}
