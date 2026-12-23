import { orders } from '@/lib/api/resources/orders';
import { normalizeOrderCode, publicOrderSchema } from '@/lib/api/schemas/orders';
import { apiOk, apiFail } from '@/lib/api/response';
import { readSessionUserId } from '@/lib/auth/cookie';

/**
 * Order Lookup — public, by Order Code or Carrier Tracking Code (ADR-0022,
 * superseding the emailed-link flow of ADR-0006). An Order Code is the credential,
 * which is why those must stay random; the carrier's is not, so by it anyone but the
 * order's owner (the session's member) gets a masked read. The resource does both.
 */
export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get('code') ?? '';
  if (!normalizeOrderCode(code)) return apiFail('validation_failed', 'code is required', { field: 'code' });

  const order = await orders.lookUp(code, await readSessionUserId());
  if (!order) return apiFail('not_found', 'No order matches that code');
  // Projected: it names no owner or email, and of the payment only whether it is paid.
  return apiOk(publicOrderSchema.parse(order));
}
