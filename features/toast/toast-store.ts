'use client';
import { create } from 'zustand';
import type { ToastTone } from '@/components/ui/toast';

/** How long a toast stays before it leaves on its own (spec #343, "Toast host"). */
export const TOAST_VISIBLE_MS = 3000;

export interface ShownToast {
  /** New on every `show`, so the same text shown twice is announced twice. */
  id: number;
  tone: ToastTone;
  message: string;
}

interface ToastStore {
  /** The last toast shown. Kept while `open` is false so it can leave with its text, then cleared. */
  toast: ShownToast | null;
  open: boolean;
  show: (tone: ToastTone, message: string) => void;
  dismiss: () => void;
  /** Drops the text once the exit is over; a no-op if a newer toast is open by then. */
  clear: () => void;
}

let nextId = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

/**
 * One toast at a time for the whole site: a newer one replaces the old, and it leaves after
 * `TOAST_VISIBLE_MS` or on its close button. Module-level, so a toast set just before a move to
 * another page is still there after it. Not persisted. `ToastHost` renders it.
 */
export const useToastStore = create<ToastStore>((set) => ({
  toast: null,
  open: false,
  show: (tone, message) => {
    clearTimeout(timer);
    set({ toast: { id: ++nextId, tone, message }, open: true });
    timer = setTimeout(() => useToastStore.getState().dismiss(), TOAST_VISIBLE_MS);
  },
  dismiss: () => {
    clearTimeout(timer);
    set({ open: false });
  },
  clear: () => set((s) => (s.open ? s : { toast: null })),
}));

/** The one call any client code uses to show a toast. */
export const showToast = (tone: ToastTone, message: string) => useToastStore.getState().show(tone, message);
