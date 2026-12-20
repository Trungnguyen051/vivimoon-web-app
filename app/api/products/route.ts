import { catalog } from '@/lib/api/resources/catalog';
import { productQuerySchema } from '@/lib/api/schemas/catalog';
import { apiOk } from '@/lib/api/response';
import { parseQuery } from '@/lib/api/route-helpers';

/** The Listing read over every lens: filters, sort, page and Default Rx in; one page and the controls' data out. */
export async function GET(request: Request) {
  const query = parseQuery(request, productQuerySchema);
  if (!query.ok) return query.response;
  return apiOk(await catalog.getListing(query.data));
}
