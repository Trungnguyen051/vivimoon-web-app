import { EmptyTitledOutline } from '@/components/commerce/reading-outlines';
import { PageTransition } from '@/components/layout/page-transition';

export default function Loading() {
  return (
    <PageTransition>
      <EmptyTitledOutline isLong />
    </PageTransition>
  );
}
