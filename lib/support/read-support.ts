import { cache } from 'react';
import { support } from '@/lib/api/resources/support';

/** One Guide, and one Policy: one read per request, shared by the layout that answers 404, the page and its title. */
export const readGuide = cache((slug: string) => support.getGuideBySlug(slug));
export const readPolicy = cache((name: string) => support.getPolicyByName(name));
