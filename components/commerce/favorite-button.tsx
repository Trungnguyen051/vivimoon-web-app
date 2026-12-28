'use client';
import { useEffect, useRef, useState } from 'react';
import { toGa4Items } from '@/lib/analytics/events';
import { useAnalytics } from '@/lib/analytics/use-analytics';
import { apiRequest } from '@/lib/api/client';
import { useSessionStore } from '@/features/session/session-store';
import { openAuth } from '@/features/auth/auth-store';
import { useFavoritesStore } from '@/features/account/favorites-store';
import { showToast } from '@/features/toast/toast-store';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { Product } from '@/lib/api/schemas/catalog';
import { Heart } from '@/components/ui/heart';

/**
 * @summary Saves a product to the member's Favorites, as the kit's Heart; a signed-out press opens the sign-in pop-up. For the bare heart with no saving, use the kit's `Heart`.
 *
 * Reads whether the product is saved once signed in, and toggles it through the favorites API;
 * the heart changes only once the save has succeeded. A saved removal goes to the favorites store, a failed save to the red toast.
 */
export function FavoriteButton({
  product, dict, size = 'small', label, className,
}: {
  /** The lens it saves. */
  product: Product; dict: Dictionary['favorites'];
  /** The heart's name where many sit on one page, e.g. "Thêm Sandkiss vào yêu thích". */
  label?: string;
  /** The kit's Heart size (#272): 28 or 40. */
  size?: 'small' | 'big';
  className?: string;
}) {
  const productId = product.id;
  const { track } = useAnalytics();
  const memberId = useSessionStore((s) => s.user?.id);
  /** The heart of one member for one lens; none for a guest. Another member's, or a signed-out one's, is not shown (B14). */
  const of = memberId && `${memberId} ${productId}`;
  const [saved, setSaved] = useState<{ of: string; on: boolean }>();
  const favorited = !!of && saved?.of === of && saved.on;
  const [busy, setBusy] = useState(false);
  /** A tap was saved since the list was asked for. */
  const tapped = useRef(false);

  useEffect(() => {
    if (!of) return;
    let cancelled = false;
    tapped.current = false;
    apiRequest<Product[]>('/api/account/favorites').then((result) => {
      if (cancelled || !result.ok) return;
      // A tap saved meanwhile is newer than this list (B13).
      if (!tapped.current) setSaved({ of, on: result.data.some((p) => p.id === productId) });
    });
    return () => { cancelled = true; };
  }, [of, productId]);

  async function toggle() {
    if (!of) {
      openAuth('sign-in');
      return;
    }
    setBusy(true);
    const result = favorited
      ? await apiRequest(`/api/account/favorites/${productId}`, { method: 'DELETE' })
      : await apiRequest('/api/account/favorites', { method: 'POST', body: { productId } });
    setBusy(false);
    if (!result.ok) {
      // An ended session already opened the sign-in pop-up.
      if (result.error.code !== 'unauthorized') showToast('error', dict.saveFailed);
      return;
    }
    if (!favorited) track({ name: 'add_to_wishlist', params: { items: toGa4Items([{ product }]) } });
    tapped.current = true;
    setSaved({ of, on: !favorited });
    useFavoritesStore.getState().recordSaved(productId, !favorited);
  }

  return (
    <Heart
      pressed={favorited}
      size={size}
      disabled={busy}
      onPressedChange={toggle}
      aria-label={label ?? dict.add}
      className={className}
    />
  );
}
