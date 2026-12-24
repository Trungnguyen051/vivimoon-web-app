import { cache } from 'react';
import { editorial } from '@/lib/api/resources/editorial';

/** One Article: one read per request, shared by the layout that answers 404, the page and its title. */
export const readArticle = cache((slug: string) => editorial.getArticleBySlug(slug));
