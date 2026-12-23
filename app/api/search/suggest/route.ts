import { parseQuery } from '@/lib/api/route-helpers';
import { search } from '@/lib/api/resources/search';
import { searchSuggestQuerySchema } from '@/lib/api/schemas/search';
import { apiOk } from '@/lib/api/response';

/** `GET /api/search/suggest?q=&locale=`: what the search panel shows while typing, from 2 characters (spec #484). */
export async function GET(request: Request) {
  const query = parseQuery(request, searchSuggestQuerySchema);
  return query.ok ? apiOk(await search.getSuggestions(query.data)) : query.response;
}
