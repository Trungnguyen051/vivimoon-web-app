import { catalog } from '@/lib/api/resources/catalog';
import { productQuerySchema } from '@/lib/api/schemas/catalog';
import { apiOk, apiFail } from '@/lib/api/response';

/** The Listing read of one Collection: the same parameters and answer as `GET /api/products`. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const parsed = productQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return apiFail('validation_failed', first.message, { field: first.path.join('.') });
  }
  const listing = await catalog.getListing(parsed.data, slug);
  if (!listing) return apiFail('not_found', `No collection with slug "${slug}"`);
  return apiOk(listing);
}
