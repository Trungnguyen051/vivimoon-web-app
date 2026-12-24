import { ListingOutline } from '@/components/commerce/listing-outline';
import { PageTransition } from '@/components/layout/page-transition';

export default function Loading() {
  return (
    <PageTransition>
      <ListingOutline />
    </PageTransition>
  );
}
