'use client';
import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api/client';

type Settled = { key: string; names: string[]; failed: boolean };

/** One names list from `GET /api/locations`; a null `url` reads nothing. Loading is "no settled read for this url and try yet". */
function useNames(url: string | null, attempt: number) {
  const [settled, setSettled] = useState<Settled | null>(null);
  const key = `${url}#${attempt}`;
  useEffect(() => {
    if (url === null) return;
    let cancelled = false;
    apiRequest<string[]>(url).then((result) => {
      if (!cancelled) setSettled({ key, names: result.ok ? result.data : [], failed: !result.ok });
    });
    return () => { cancelled = true; };
  }, [url, key]);
  const current = url !== null && settled?.key === key ? settled : null;
  return { names: current?.names ?? [], loading: url !== null && !current, failed: current?.failed ?? false };
}

/** The provinces, and the wards of `province` (none until one is picked). `retry` re-reads whichever failed. */
export function useLocations(province: string) {
  const [attempt, setAttempt] = useState(0);
  const provinces = useNames('/api/locations', attempt);
  const wards = useNames(province ? `/api/locations?province=${encodeURIComponent(province)}` : null, attempt);
  return {
    provinces: provinces.names,
    wards: wards.names,
    provincesLoading: provinces.loading,
    wardsLoading: wards.loading,
    failed: provinces.failed || wards.failed,
    retry: () => setAttempt((n) => n + 1),
  };
}

export type Locations = ReturnType<typeof useLocations>;
