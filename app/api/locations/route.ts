import { locations } from '@/lib/api/resources/locations';
import { apiOk } from '@/lib/api/response';

/** No query: the provinces. `?province=`: that province's wards. */
export async function GET(request: Request) {
  const province = new URL(request.url).searchParams.get('province');
  return apiOk(province ? await locations.wards(province) : await locations.provinces());
}
