import type { Metadata } from 'next';
import { notFoundMetadata } from '@/lib/seo/page-metadata';

export { default } from './not-found-view';

/** A server file beside its client view, which can export no metadata: the tab says the page is missing in the visitor's language. */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return notFoundMetadata((await params).locale);
}
