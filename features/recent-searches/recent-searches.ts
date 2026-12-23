import { fold } from '@/lib/text/fold';
import { deviceStorage } from '@/lib/utils/browser-storage';

/**
 * Recent searches (spec #484): the words this device searched for, newest first. They live on the device only and are
 * sent nowhere, so a guest and a member see the same list.
 */
export const RECENT_SEARCHES_KEY = 'vivimoon:recent-searches';
export const RECENT_SEARCHES_MAX = 8;

/** The list with these words at the front, in their newest spelling: the same words in other capitals or accents, and the oldest past the cap, go. */
export const withSearch = (recent: string[], words: string): string[] =>
  [words, ...recent.filter((other) => fold(other) !== fold(words))].slice(0, RECENT_SEARCHES_MAX);

export function readRecentSearches(): string[] {
  try {
    // Device storage is untrusted: anything that is not a list of strings reads as none.
    const parsed: unknown = JSON.parse(deviceStorage.getItem(RECENT_SEARCHES_KEY) ?? '[]');
    return Array.isArray(parsed) && parsed.every((words) => typeof words === 'string') ? parsed.slice(0, RECENT_SEARCHES_MAX) : [];
  } catch {
    return [];
  }
}

export function writeRecentSearches(recent: string[]): void {
  try {
    deviceStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(recent));
  } catch {
    // Storage full: Search still works, the words just are not remembered.
  }
}
