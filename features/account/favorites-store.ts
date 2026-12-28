'use client';
import { create } from 'zustand';
import { useSessionStore } from '@/features/session/session-store';

interface FavoritesStore {
  /** Lenses this member un-hearted since the page loaded, so the favorites page can drop them at once. */
  removed: ReadonlySet<string>;
  /** Records a saved change of one heart. */
  recordSaved: (productId: string, favorited: boolean) => void;
}

/** Hearts saved off in this visit; FavoriteButton writes it, the favorites grid reads it. Not persisted. */
export const useFavoritesStore = create<FavoritesStore>((set) => ({
  removed: new Set(),
  recordSaved: (productId, favorited) => set(({ removed }) => {
    const next = new Set(removed);
    if (favorited) next.delete(productId); else next.add(productId);
    return { removed: next };
  }),
}));

// The next member's favourites are their own: a lens the last one took out may be among them.
useSessionStore.subscribe((now, before) => {
  if (now.user?.id !== before.user?.id) useFavoritesStore.setState({ removed: new Set() });
});
