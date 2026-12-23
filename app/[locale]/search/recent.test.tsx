import { beforeEach, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { readRecentSearches } from '@/features/recent-searches/recent-searches';
import { SEARCH_TABS } from '@/lib/api/schemas/search';
import { locales } from '@/lib/i18n/config';
import SearchPage from './page';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  // The Lens tab's sort reads the address.
  usePathname: () => '/vi/search',
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => localStorage.clear());

/** Spec #484: "A Search is saved when its results page opens", whatever it finds. */
it.each(locales.flatMap((locale) => SEARCH_TABS.flatMap((tab) => ['gray', 'kính râm'].map((q) => [locale, tab, q] as const))))(
  'saves the Search on the device as its results page opens (%s, tab %s, "%s")', async (locale, tab, q) => {
    render(await SearchPage({ params: Promise.resolve({ locale }), searchParams: Promise.resolve({ q: ` ${q} `, tab }) }));
    expect(readRecentSearches()).toEqual([q]);
  });
