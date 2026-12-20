'use client';
import { create } from 'zustand';
import type { CartLine } from './cart.types';

/**
 * The mini cart drawer's open state. Since spec #384 no "Thêm vào giỏ" calls
 * `show` (the picture flies to the header's cart instead); the Cart spec
 * deletes the mini cart and this store. Not persisted.
 */
export const useMiniCartStore = create<{
  open: boolean;
  added: CartLine[];
  show: (added: CartLine[]) => void;
  setOpen: (open: boolean) => void;
}>((set) => ({
  open: false,
  added: [],
  show: (added) => set({ open: true, added }),
  setOpen: (open) => set({ open }),
}));
