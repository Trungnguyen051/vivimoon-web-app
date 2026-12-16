import { orders, OrderError } from '@/lib/api/resources/orders';
import { apiOk, apiFail } from '@/lib/api/response';
import { readSessionUserId } from '@/lib/auth/cookie';

/**
 * The member's delivered, paid order lines of this product with no live Review, newest order first.
 * Drives "Viết đánh giá" on the product page: none, one (straight to the form) or several (a picker).
 */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const userId = await readSessionUserId();
  if (!userId) return apiFail('unauthorized', 'Sign in to write a review');

  const { slug } = await params;
  try {
    return apiOk(await orders.reviewableLines(userId, slug));
  } catch (error) {
    if (error instanceof OrderError) return apiFail(error.code, error.message);
    throw error;
  }
}
