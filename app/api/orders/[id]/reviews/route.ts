import { orders, OrderError } from '@/lib/api/resources/orders';
import { reviewCreateSchema } from '@/lib/api/schemas/catalog';
import { apiOk, apiFail } from '@/lib/api/response';
import { parseBody } from '@/lib/api/route-helpers';
import { readSessionUserId } from '@/lib/auth/cookie';

/** A member writes a Review of one line of their own delivered, paid order. It waits in Review Moderation. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await readSessionUserId();
  if (!userId) return apiFail('unauthorized', 'Sign in to write a review');

  const parsed = await parseBody(request, reviewCreateSchema);
  if (!parsed.ok) return parsed.response;

  const { id } = await params;
  try {
    const review = await orders.writeReview(userId, id, parsed.data);
    return apiOk({ id: review.id, status: review.status }, { status: 201 });
  } catch (error) {
    if (error instanceof OrderError) return apiFail(error.code, error.message, { field: error.field });
    throw error;
  }
}
