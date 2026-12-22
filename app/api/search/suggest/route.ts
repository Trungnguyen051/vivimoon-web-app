import { catalog } from '@/lib/api/resources/catalog';
import { SEARCH_MAX_LENGTH, searchWordsSchema } from '@/lib/api/schemas/search';
import { apiOk, apiFail } from '@/lib/api/response';

/** `GET /api/search/suggest?q=` — what the Search panel shows while typing (#260). */
export async function GET(request: Request) {
  const parsed = searchWordsSchema.safeParse(new URL(request.url).searchParams.get('q'));
  if (!parsed.success) {
    return apiFail('validation_failed', `q must be 1 to ${SEARCH_MAX_LENGTH} characters`, { field: 'q' });
  }
  return apiOk(await catalog.searchSuggestions(parsed.data));
}
