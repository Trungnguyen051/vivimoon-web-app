import { catalog } from '@/lib/api/resources/catalog';
import { productQuerySchema } from '@/lib/api/schemas/catalog';
import { apiOk, apiFail } from '@/lib/api/response';
import { parseQuery } from '@/lib/api/route-helpers';

/** The Listing read of one Collection: the same parameters and answer as `GET /api/products`. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const query = parseQuery(request, productQuerySchema);
  if (!query.ok) return query.response;
  const listing = await catalog.getListing(query.data, slug);
  if (!listing) return apiFail('not_found', `No collection with slug "${slug}"`);
  return apiOk(listing);
}
