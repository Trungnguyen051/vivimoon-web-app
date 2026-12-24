import { notFound } from 'next/navigation';
import { readCollection } from '@/lib/products/read-collection';

/** Above the loading screen, whose first byte fixes the answer at 200: an unknown Listing is still answered 404 (spec #585). */
export default async function ListingLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  if (!(await readCollection((await params).slug))) notFound();
  return children;
}
