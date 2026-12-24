import { cookies } from 'next/headers';
import { ListingOutline } from '@/components/commerce/listing-outline';
import { PageTransition } from '@/components/layout/page-transition';
import { readListingMarks } from '@/lib/products/listing-marks';

export default async function Loading() {
  const marks = readListingMarks(await cookies());
  return (
    <PageTransition>
      <ListingOutline marks={marks} />
    </PageTransition>
  );
}
