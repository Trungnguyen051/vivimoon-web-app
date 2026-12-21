import { vouchers } from '@/lib/api/resources/vouchers';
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
