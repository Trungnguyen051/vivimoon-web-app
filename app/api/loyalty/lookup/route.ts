import { loyalty } from '@/lib/api/resources/loyalty';
import { loyaltyLookupRequestSchema } from '@/lib/api/schemas/loyalty';
import { apiOk, apiFail } from '@/lib/api/response';
import { parseBody } from '@/lib/api/route-helpers';
import { readSessionUserId } from '@/lib/auth/cookie';

/** The signed-in member's own result, for the Loyalty Lookup page's server read: the session is all it needs. */
export async function GET() {
  const userId = await readSessionUserId();
  const result = userId ? await loyalty.ownLookup(userId) : null;
  return result ? apiOk(result) : apiFail('unauthorized', 'Sign in to see your member tier');
}

/** A `POST`, so the phone never sits in an address or a server log. */
export async function POST(request: Request) {
  const parsed = await parseBody(request, loyaltyLookupRequestSchema);
  if (!parsed.ok) return parsed.response;
  const result = await loyalty.lookup(parsed.data, await readSessionUserId());
  return result ? apiOk(result) : apiFail('phone_unverified', 'Verify this phone to see its member tier');
}
