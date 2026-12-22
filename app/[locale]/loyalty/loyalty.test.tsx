import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import type { LoyaltyLookup } from '@/lib/api/schemas/loyalty';
import { TIERS } from '@/lib/api/schemas/loyalty';
import { formatPrice, formatTime } from '@/lib/utils/format';
import { ToastHost } from '@/features/toast/toast-host';
import { CHALLENGE, NEW_PHONE as PHONE, codeField, confirmButton, enter, fail, ok, pluralOf, resetPopup, toast } from '@/tests/auth-popup';
import { atWidth } from '@/tests/at-width';
import LoyaltyPage, { generateMetadata } from './page';

/** The Loyalty Lookup page (spec #466): driven as a shopper does, its three requests answered here. */
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/vi/loyalty',
  notFound: () => { throw new Error('NEXT_NOT_FOUND'); },
}));

const TOKEN = 'lkp-1';
const CODE = '482913';
const RESULT: LoyaltyLookup = {
  phone: PHONE, name: 'Nguyễn Minh Anh', shortName: 'Minh Anh', memberSince: '2025-03', tier: 'vip-vilenser', totalSpend: 6_250_000,
  tiers: TIERS.map((id, i) => ({ id, minSpend: i })), updatedAt: '2026-11-12T02:30:00.000Z',
  next: { tier: 'svip-vilenser', remaining: 3_750_000, benefit: 'giảm 15%' }, progress: 0.25,
};
const UNVERIFIED = () => fail({ code: 'phone_unverified', message: 'Verify this phone' }, 403);
const DOWN = () => fail({ code: 'internal', message: 'Down' }, 500);

type Answer = () => Response | Promise<Response>;
/** The lookup refuses without a token and answers with one, as the read does; a test swaps any of the three. */
function network(answers: { lookup?: (body: { phone: string; lookupToken?: string }) => Response | Promise<Response>; send?: Answer; verify?: Answer } = {}) {
  const lookup = answers.lookup ?? ((body) => (body.lookupToken === TOKEN ? ok({ ...RESULT, phone: body.phone }) : UNVERIFIED()));
  const fetchMock = vi.fn(async (path: string, init: { body: string }) => {
    if (path === '/api/loyalty/lookup') return lookup(JSON.parse(init.body));
    if (path === '/api/auth/otp/request') return (answers.send ?? (() => ok(CHALLENGE)))();
    if (path === '/api/auth/otp/verify') return (answers.verify ?? (() => ok({ kind: 'lookup', lookupToken: TOKEN })))();
    throw new Error(`unexpected request: ${path}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return {
    /** What was sent to one address, in order. */
    sent: (path: string) => fetchMock.mock.calls.filter(([to]) => to === path).map(([, init]) => JSON.parse(init.body)),
  };
}

async function open(locale: Locale = 'vi') {
  const dict = getDictionary(locale);
  render(
    <>
      {await LoyaltyPage({ params: Promise.resolve({ locale }) })}
      <ToastHost label={dict.common.notifications} closeLabel={dict.common.close} />
    </>,
  );
  return { dict, t: dict.loyaltyLookup };
}
type Dict = ReturnType<typeof getDictionary>;
const phoneField = (dict: Dict) => screen.getByRole('textbox', { name: dict.auth.phone });
const submit = (dict: Dict) => screen.getByRole('button', { name: dict.loyaltyLookup.submit });
async function askFor(dict: Dict, phone = PHONE) {
  await enter(phoneField(dict), phone);
  await userEvent.click(submit(dict));
}
const popup = (dict: Dict) => screen.findByRole('dialog', { name: dict.auth.code.title });
const popupGone = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
async function typeCode(dict: Dict) {
  await popup(dict);
  await enter(codeField(dict), CODE);
  await userEvent.click(confirmButton(dict));
}
const result = (dict: Dict) => screen.findByRole('region', { name: dict.loyaltyLookup.result });

beforeEach(resetPopup);
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the Loyalty Lookup page', () => {
  it.each(locales)('is titled by its heading, in %s', async (locale) => {
    const { t } = await open(locale);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(t.title);
    expect(await generateMetadata({ params: Promise.resolve({ locale }) })).toEqual({ title: t.title });
    expect(getDictionary('vi').loyaltyLookup.title).toBe('Tra cứu hạng thành viên');
  });

  it('is not found under a locale that does not exist', async () => {
    const params = Promise.resolve({ locale: 'fr' });
    await expect(LoyaltyPage({ params })).rejects.toThrow('NEXT_NOT_FOUND');
    await expect(generateMetadata({ params })).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it.each(locales)('goes from a phone, through its code, to the result, with focus on its heading, in %s', async (locale) => {
    const { sent } = network();
    const { dict, t } = await open(locale);
    await askFor(dict);
    const dialog = within(await popup(dict));
    expect(dialog.getByText(/0938 123 123/)).toBeInTheDocument();
    expect(sent('/api/auth/otp/request')).toEqual([{ identifier: PHONE, purpose: 'lookup' }]);

    await typeCode(dict);
    const region = within(await result(dict));
    const heading = region.getByRole('heading', { level: 2, name: fill(t.greetingNamed, { name: 'Minh Anh' }) });
    await waitFor(() => expect(heading).toHaveFocus());
    await popupGone();
    expect(heading).toHaveFocus();
    expect(sent('/api/auth/otp/verify')).toEqual([{ otpId: CHALLENGE.otpId, code: CODE }]);
    expect(sent('/api/loyalty/lookup')).toEqual([{ phone: PHONE }, { phone: PHONE, lookupToken: TOKEN }]);
    for (const text of [dict.tiers['vip-vilenser'], 'Nguyễn Minh Anh', PHONE, '03/2025', formatPrice(6_250_000, 'VND', locale)]) {
      expect(region.getByText(text)).toBeInTheDocument();
    }
  });

  it('keeps the unlock in memory only, and asks no second code for the phone it opened', async () => {
    const { sent } = network();
    const { dict } = await open();
    await askFor(dict);
    await typeCode(dict);
    await result(dict);
    expect([window.location.href, document.cookie, JSON.stringify({ ...localStorage }), JSON.stringify({ ...sessionStorage })].join()).not.toMatch(new RegExp(`${TOKEN}|${PHONE}`));
    await popupGone();
    await userEvent.click(submit(dict));
    await waitFor(() => expect(sent('/api/loyalty/lookup')).toHaveLength(3));
    expect(sent('/api/auth/otp/request')).toHaveLength(1);
  });

  it('shows the result at once, with no code, when the read allows it', async () => {
    const { sent } = network({ lookup: () => ok(RESULT) });
    const { dict } = await open();
    await askFor(dict);
    await result(dict);
    expect(sent('/api/auth/otp/request')).toEqual([]);
  });

  it.each(['', '09381', '9938123123'])('refuses "%s" before anything is sent, with focus on the field', async (typed) => {
    network();
    const { dict } = await open();
    if (typed) await enter(phoneField(dict), typed);
    await userEvent.click(submit(dict));
    expect(screen.getByRole('alert')).toHaveTextContent(dict.checkout.errors.invalidPhone);
    expect(phoneField(dict)).toHaveFocus();
    expect(phoneField(dict)).toBeInvalid();
    expect(fetch).not.toHaveBeenCalled();
    await enter(phoneField(dict), '1');
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
  });

  it('shows the tries left after a wrong code and stays in the pop-up', async () => {
    network({ verify: () => fail({ code: 'wrong_code', message: 'Wrong', triesLeft: 4 }, 401) });
    const { dict } = await open();
    await askFor(dict);
    await typeCode(dict);
    expect(await within(await popup(dict)).findByText(pluralOf('vi', dict.auth.code.wrongCode, 4))).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: dict.loyaltyLookup.result })).not.toBeInTheDocument();
  });

  it.each([{ kind: 'reset', resetToken: 'r' }, { kind: 'session', user: { id: 'u-1' } }])('shows a failure when the code answers with a $kind, not an unlock', async (answer) => {
    network({ verify: () => ok(answer) });
    const { dict } = await open();
    await askFor(dict);
    await typeCode(dict);
    expect(await within(await popup(dict)).findByText(dict.auth.code.failed)).toBeInTheDocument();
  });

  it('goes back to the phone field from "Đổi số điện thoại", the number still in it', async () => {
    network();
    const { dict } = await open();
    await askFor(dict);
    await userEvent.click(within(await popup(dict)).getByRole('button', { name: dict.auth.code.changePhone }));
    await popupGone();
    await waitFor(() => expect(phoneField(dict)).toHaveFocus());
    expect(phoneField(dict)).toHaveValue('0938 123 123');
  });

  it('closes by its X with no toast and no result, and gives focus back to the button', async () => {
    network();
    const { dict } = await open();
    await askFor(dict);
    await userEvent.click(within(await popup(dict)).getByRole('button', { name: dict.common.close }));
    await popupGone();
    await waitFor(() => expect(submit(dict)).toHaveFocus());
    expect(toast()).toBeUndefined();
    expect(screen.queryByRole('region', { name: dict.loyaltyLookup.result })).not.toBeInTheDocument();
  });

  it.each([true, false])('closes by Esc on desktop only (desktop: %s)', async (desktop) => {
    atWidth(desktop);
    network();
    const { dict } = await open();
    await askFor(dict);
    await popup(dict);
    await userEvent.keyboard('{Escape}');
    if (desktop) await popupGone();
    else expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('shows no result when the pop-up was closed while its code was being checked', async () => {
    let answer!: (response: Response) => void;
    const { sent } = network({ verify: () => new Promise((resolve) => { answer = resolve; }) });
    const { dict } = await open();
    await askFor(dict);
    await typeCode(dict);
    await userEvent.click(within(await popup(dict)).getByRole('button', { name: dict.auth.code.changePhone }));
    answer(ok({ kind: 'lookup', lookupToken: TOKEN }));
    await popupGone();
    expect(sent('/api/loyalty/lookup')).toHaveLength(1);
    expect(phoneField(dict)).toHaveFocus();
  });

  it('ignores the late answer to one phone\'s code once another phone\'s pop-up is open', async () => {
    let answer!: (response: Response) => void;
    let codes = 0;
    const { sent } = network({
      send: () => ok({ ...CHALLENGE, otpId: `otp-${++codes}` }),
      verify: () => new Promise((resolve) => { answer = resolve; }),
    });
    const { dict } = await open();
    await askFor(dict);
    await typeCode(dict);
    await userEvent.click(within(await popup(dict)).getByRole('button', { name: dict.auth.code.changePhone }));
    await popupGone();
    await userEvent.clear(phoneField(dict));
    await askFor(dict, '0912345678');
    await popup(dict);
    await act(async () => answer(ok({ kind: 'lookup', lookupToken: TOKEN })));
    expect(within(screen.getByRole('dialog')).getByText(/0912 345 678/)).toBeInTheDocument();
    expect(sent('/api/loyalty/lookup')).toEqual([{ phone: PHONE }, { phone: '0912345678' }]);
  });

  it('says so, and sends no second code, when the read still refuses the phone after its code', async () => {
    const { sent } = network({ lookup: UNVERIFIED });
    const { dict, t } = await open();
    await askFor(dict);
    await typeCode(dict);
    await popupGone();
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(t.failed));
    expect(sent('/api/auth/otp/request')).toHaveLength(1);
  });

  it('hides the result and asks a new code once the unlock has expired', async () => {
    let expired = false;
    network({ lookup: ({ lookupToken }) => (lookupToken && !expired ? ok(RESULT) : UNVERIFIED()) });
    const { dict } = await open();
    await askFor(dict);
    await typeCode(dict);
    await result(dict);
    await popupGone();
    expired = true;
    await userEvent.click(submit(dict));
    await popup(dict);
    expect(screen.queryByText(RESULT.name!)).not.toBeInTheDocument();
  });

  it.each(locales)('says so when the lookup, the code request or the read after the code fails, in %s', async (locale) => {
    const { dict, t } = await open(locale);
    const line = () => screen.getByRole('alert');

    network({ lookup: DOWN });
    await askFor(dict);
    await waitFor(() => expect(line()).toHaveTextContent(t.failed));

    network({ send: DOWN });
    await userEvent.click(submit(dict));
    await waitFor(() => expect(line()).toHaveTextContent(dict.auth.code.sendFailed));

    const lockedUntil = '2026-12-23T08:30:00.000Z';
    network({ send: () => fail({ code: 'rate_limited', message: 'Locked', lockedUntil }, 429) });
    await userEvent.click(submit(dict));
    await waitFor(() => expect(line()).toHaveTextContent(fill(dict.auth.code.locked, { time: formatTime(lockedUntil, locale) })));

    network({ lookup: ({ lookupToken }) => (lookupToken ? DOWN() : UNVERIFIED()) });
    await userEvent.click(submit(dict));
    await typeCode(dict);
    await popupGone();
    await waitFor(() => expect(line()).toHaveTextContent(t.failed));
  });

  it('sends one request for a double press', async () => {
    let answer!: (response: Response) => void;
    const { sent } = network({ lookup: () => new Promise((resolve) => { answer = resolve; }) });
    const { dict } = await open();
    await enter(phoneField(dict), PHONE);
    await userEvent.dblClick(submit(dict));
    expect(sent('/api/loyalty/lookup')).toHaveLength(1);
    answer(ok(RESULT));
    await result(dict);
  });

  it.each(TIERS)('names %s on the card and hides what the read left out', async (tier) => {
    network({ lookup: () => ok({ phone: PHONE, tier, tiers: RESULT.tiers, totalSpend: 0, updatedAt: RESULT.updatedAt }) });
    const { dict, t } = await open();
    await askFor(dict);
    const region = within(await result(dict));
    expect(region.getByRole('heading', { level: 2 })).toHaveTextContent(new RegExp(`^${t.greeting}$`));
    expect(region.getByText(dict.tiers[tier])).toBeInTheDocument();
    expect(region.getByText('0₫')).toBeInTheDocument();
    expect(region.getByText(t.card.phone)).toBeInTheDocument();
    for (const label of [t.card.name, t.card.memberSince]) expect(region.queryByText(label)).not.toBeInTheDocument();
  });

  it('greets by the full name when the read has no short one', async () => {
    network({ lookup: () => ok({ ...RESULT, shortName: undefined }) });
    const { dict } = await open();
    await askFor(dict);
    expect(within(await result(dict)).getByRole('heading', { level: 2 })).toHaveTextContent('Xin chào, Nguyễn Minh Anh');
  });
});
