import { vouchers } from '@/lib/api/resources/vouchers';
import { VoucherSaveError } from '@/lib/api/resources/vouchers/mock';
import { voucherSaveSchema } from '@/lib/api/schemas/cart';
import { parseBody } from '@/lib/api/route-helpers';
import { apiOk, apiFail } from '@/lib/api/response';
import { readSessionUserId } from '@/lib/auth/cookie';
import { parseWalletTab } from '@/lib/vouchers/wallet';
import { firstParam } from '@/lib/utils/search-params';

/** `?tab=` is `available`, `used` or `expired`; a malformed or absent one reads as `available` (spec #425). */
export async function GET(request: Request) {
  const userId = await readSessionUserId();
  if (!userId) return apiFail('unauthorized', 'Sign in to view your vouchers');
  const tab = parseWalletTab(firstParam(new URL(request.url).searchParams.getAll('tab')));
  return apiOk(await vouchers.wallet(userId, tab));
}

/** Saves the typed code into the member's wallet and answers the wallet voucher; `not_found` for an unknown or expired code and `conflict` for one already held (spec #425). */
export async function POST(request: Request) {
  const userId = await readSessionUserId();
  if (!userId) return apiFail('unauthorized', 'Sign in to save a voucher');
  const parsed = await parseBody(request, voucherSaveSchema);
  if (!parsed.ok) return parsed.response;
  try {
    return apiOk(await vouchers.save(userId, parsed.data.code));
  } catch (error) {
    if (error instanceof VoucherSaveError) return apiFail(error.code, error.message);
    throw error;
  }
}
