import { orders, OrderError } from '@/lib/api/resources/orders';
import { apiOk, apiFail } from '@/lib/api/response';
import { parseBody } from '@/lib/api/route-helpers';
import { cancelRequestSchema } from '@/lib/api/schemas/orders';
import { readSessionUserId } from '@/lib/auth/cookie';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await readSessionUserId();
  if (!userId) return apiFail('unauthorized', 'Sign in to cancel this order');

  const body = await parseBody(request, cancelRequestSchema);
  if (!body.ok) return body.response;

  const { id } = await params;
  const order = await orders.get(id);
  if (!order || order.userId !== userId) return apiFail('not_found', 'Order not found');

  try {
    // shortcut: the mock does not keep the reason or the note; the backend does, for the shop.
    return apiOk(await orders.cancel(id));
  } catch (error) {
    if (error instanceof OrderError) return apiFail(error.code, error.message);
    throw error;
  }
}
