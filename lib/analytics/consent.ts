'use client';
import { useSyncExternalStore } from 'react';
import { deviceStorage } from '@/lib/utils/browser-storage';

export const CONSENT_KEY = 'vivimoon:analytics-consent';
/** Which wording was answered. Raise it when `consent.question` comes to ask for something else: everyone is then asked again. */
const NOTICE = 1;

export type ConsentAnswer = 'granted' | 'denied';

const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());
/** The footer's link that opened the question again, until it is answered. */
let opener: HTMLElement | undefined;

/** What the shopper answered on this device about measuring visits (#552); undefined until they do, which measures nothing. */
export function consentAnswer(): ConsentAnswer | undefined {
  try {
    // Device storage is untrusted: anything that is not an answer to this notice reads as none.
    const kept = JSON.parse(deviceStorage.getItem(CONSENT_KEY) ?? 'null');
    return kept?.notice === NOTICE && (kept.answer === 'granted' || kept.answer === 'denied') ? kept.answer : undefined;
  } catch {
    return undefined;
  }
}

export function answerConsent(answer: ConsentAnswer): void {
  deviceStorage.setItem(CONSENT_KEY, JSON.stringify({ answer, at: new Date().toISOString(), notice: NOTICE }));
  opener?.focus({ preventScroll: true });
  opener = undefined;
  changed();
}

/** Asks again, for a shopper who may want another answer; the one they gave holds until then. */
export function reopenConsent(from: HTMLElement): void {
  opener = from;
  changed();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener); // answered in another tab
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

const reopened = () => opener !== undefined;
const asking = () => reopened() || consentAnswer() === undefined;

/** Whether visits may be measured, following the answer. The server cannot see it and says no. */
export const useConsentGranted = () => useSyncExternalStore(subscribe, () => consentAnswer() === 'granted', () => false);

/** Whether the question is on screen, and whether the shopper opened it themselves. The server cannot know and shows none. */
export const useConsentQuestion = () => ({
  asking: useSyncExternalStore(subscribe, asking, () => false),
  reopened: useSyncExternalStore(subscribe, reopened, () => false),
});
