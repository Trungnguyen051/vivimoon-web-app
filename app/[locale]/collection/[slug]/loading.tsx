import { cookies } from 'next/headers';
import { ListingOutline } from '@/components/commerce/listing-outline';
import { PageTop } from '@/components/layout/page-top';
import { PageTransition } from '@/components/layout/page-transition';
import { readListingMarks } from '@/lib/products/listing-marks';

export default async function Loading() {
  const marks = readListingMarks(await cookies());
  return (
    <PageTransition>
      <PageTop />
      <ListingOutline marks={marks} />
    </PageTransition>
  );
}
