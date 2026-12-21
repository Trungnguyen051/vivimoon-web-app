import { AddressError } from '@/lib/api/resources/account/mock';
import { ADDRESS_LIMIT, type AddressList } from '@/lib/api/schemas/account';
import { account } from '@/lib/api/resources/account';
import { addressCreateSchema } from '@/lib/api/schemas/account';
import { apiOk, apiFail } from '@/lib/api/response';
import { parseBody } from '@/lib/api/route-helpers';
import { readSessionUserId } from '@/lib/auth/cookie';

export async function GET() {
  const userId = await readSessionUserId();
  if (!userId) return apiFail('unauthorized', 'Sign in to view your addresses');
  return apiOk<AddressList>({ addresses: await account.listAddresses(userId), limit: ADDRESS_LIMIT });
}

export async function POST(request: Request) {
  const userId = await readSessionUserId();
  if (!userId) return apiFail('unauthorized', 'Sign in to add an address');

  const parsed = await parseBody(request, addressCreateSchema);
  if (!parsed.ok) return parsed.response;

  try {
    return apiOk<AddressList>({ addresses: await account.addAddress(userId, parsed.data), limit: ADDRESS_LIMIT });
  } catch (error) {
    if (error instanceof AddressError) return apiFail(error.code, error.message);
    throw error;
  }
}
