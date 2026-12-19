'use client';
import { create } from 'zustand';

/** One per drawn screen of the pop-up (spec #343). Callers outside the feature open only `sign-in`, `sign-up` or `forgot-password`. */
export const AUTH_STEPS = ['sign-in', 'sign-up', 'otp', 'complete-profile', 'welcome', 'forgot-password', 'new-password'] as const;
export type AuthStep = (typeof AUTH_STEPS)[number];

/**
 * Whether closing at a step abandons a sign-in or sign-up, so the red toast shows: the account
 * does not exist yet. From complete profile on it does (ADR 0035).
 */
export const CLOSING_FAILS: Record<AuthStep, boolean> = {
  'sign-in': true,
  'sign-up': true,
  otp: true,
  'complete-profile': false,
  welcome: false,
  'forgot-password': true,
  'new-password': true,
};

export interface AuthOptions {
  /** Pre-fills the step's phone field. */
  phone?: string;
  /** Where to go after a successful sign-in, instead of staying; taken only as an address on this site. */
  next?: string;
}

interface AuthStore extends AuthOptions {
  isOpen: boolean;
  /** Kept after closing, so the pop-up leaves showing the step it closed on. */
  step: AuthStep;
  /** New on every `open`, so a step opened again starts with empty fields. */
  openingId: number;
  open: (step: AuthStep, options?: AuthOptions) => void;
  close: () => void;
}

/** The one sign-in pop-up's state. `AuthPopup`, mounted once in the locale layout, renders it. */
export const useAuthStore = create<AuthStore>((set) => ({
  isOpen: false,
  step: 'sign-in',
  openingId: 0,
  open: (step, { phone, next } = {}) => set((s) => ({ isOpen: true, step, phone, next, openingId: s.openingId + 1 })),
  close: () => set({ isOpen: false }),
}));

/** Opens the pop-up from anywhere: `openAuth('sign-in', { phone, next })`. */
export const openAuth: AuthStore['open'] = (step, options) => useAuthStore.getState().open(step, options);
