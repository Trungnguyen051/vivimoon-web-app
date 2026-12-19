import { beforeEach, describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import type { LoyaltyBalance } from '@/lib/api/schemas/loyalty';
import { useToastStore } from '@/features/toast/toast-store';
import LoyaltyPage from './page';

const selfFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/server-fetch', () => ({ fetchViaSelf: selfFetch }));

const read = (member: Partial<LoyaltyBalance['member']> = {}): LoyaltyBalance => ({
  balance: 120,
  history: [],
  member: { tier: 'vilenser', tiers: ['thuong', 'vilenser', 'vip-vilenser', 'svip-vilenser'], next: { tier: 'vip-vilenser', remaining: 2_850_000 }, topTierBenefit: 'Giảm 15%', ...member },
});

async function renderPage(locale: (typeof locales)[number], answer: LoyaltyBalance) {
  selfFetch.mockResolvedValue(new Response(JSON.stringify({ ok: true, data: answer })));
  render(await LoyaltyPage({ params: Promise.resolve({ locale }) }));
}

beforeEach(() => useToastStore.setState({ toast: null, open: false }));

/** The page's server read spends a pending tier-up notice (#347), so the page announces it, as every other loyalty read does (#350). */
describe('the loyalty page and the tier-up notice', () => {
  it.each(locales)('shows the tier-up toast when its read carries the notice, in %s', async (locale) => {
    const dict = getDictionary(locale);
    await renderPage(locale, read({ tierUp: 'vilenser' }));
    expect(useToastStore.getState()).toMatchObject({ open: true, toast: { tone: 'success', message: fill(dict.accountMenu.tierUp, { tier: dict.tiers.vilenser }) } });
  });

  it('shows nothing when the read carries no notice', async () => {
    await renderPage('vi', read());
    expect(useToastStore.getState().open).toBe(false);
  });
});
