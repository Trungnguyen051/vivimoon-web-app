'use client';
import { useEffect } from 'react';
import { readRecentSearches, withSearch, writeRecentSearches } from './recent-searches';

/** Saves a Search on this device as its results page opens, the one moment it is saved (spec #484). Draws nothing. */
export function RememberSearch({ words }: { words: string }) {
  useEffect(() => writeRecentSearches(withSearch(readRecentSearches(), words)), [words]);
  return null;
}
