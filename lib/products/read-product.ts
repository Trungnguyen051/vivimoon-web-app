import { cache } from 'react';
import { catalog } from '@/lib/api/resources/catalog';

/** The lens at an address: one read per request, shared by the layout that answers 404, the page and its title. */
export const readProduct = cache((slug: string) => catalog.getProductBySlug(slug));
