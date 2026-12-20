'use client';
import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api/client';
import type { ListingAnswer } from '@/lib/api/schemas/catalog';
import type { LensPower } from '@/lib/api/schemas/rx';

export type LinePowers = { status: 'pending' | 'failed' } | { status: 'ready'; byProduct: Record<string, LensPower[]> };

/**
 * The powers each lens in the cart is sold in, read through `GET /api/products?ids=` (spec #399, ADR-0037):
 * the cart never decides which power can be bought. Reads again only when the set of lenses changes.
 * shortcut: one read for every lens, so a cart of more lenses than the read's page size fails; chunk it then.
 */
export function useLinePowers(productIds: string[]): LinePowers {
  const key = [...new Set(productIds)].sort().join(',');
  const [answer, setAnswer] = useState<{ key: string; powers: LinePowers }>({ key: '', powers: { status: 'pending' } });

  useEffect(() => {
    if (!key) return;
    let live = true;
    void apiRequest<ListingAnswer>(`/api/products?${new URLSearchParams({ ids: key })}`).then((result) => {
      if (!live) return;
      setAnswer({
        key,
        powers: result.ok
          ? { status: 'ready', byProduct: Object.fromEntries(result.data.products.map((p) => [p.id, p.powers])) }
          : { status: 'failed' },
      });
    });
    return () => { live = false; };
  }, [key]);

  // Until the read for the current set answers, the powers are pending.
  return answer.key === key ? answer.powers : { status: 'pending' };
}
