import { cache } from 'react';
import { catalog } from '@/lib/api/resources/catalog';

/** Whether a Listing's address is known, and its name: one read per request, shared by the layout that answers 404 and the page's title. */
export const readCollection = cache((slug: string) => catalog.getCollection(slug));
