import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { apiRequest } from '@/lib/api/client';
import type { LoyaltyLookup } from '@/lib/api/schemas/loyalty';
import { TIERS } from '@/lib/api/schemas/loyalty';
import { fetchViaSelf } from '@/lib/api/server-fetch';
import { formatDate, formatPrice, formatTime } from '@/lib/utils/format';
import { AccountMenu } from '@/features/account-menu/account-menu';
import { useSessionStore } from '@/features/session/session-store';
import { ToastHost } from '@/features/toast/toast-host';
import { AuthPopupMount, CHALLENGE, NEW_PHONE as PHONE, codeField, confirmButton, enter, fail, ok, pluralOf, resetPopup, signInThroughPopup, toast } from '@/tests/auth-popup';
import { openAuth } from '@/features/auth/auth-store';
import { atWidth } from '@/tests/at-width';
import { pathSegments, resolveRoute, SEGMENT_ROOT } from '@/tests/route-tree';
import LoyaltyPage, { generateMetadata } from './page';

/** The Loyalty Lookup page (spec #466): driven as a shopper does, its three requests and its one server read answered here. */
const nav = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => nav,
  unstable_rethrow: () => {},
  usePathname: () => '/vi/loyalty',
  notFound: () => { throw new Error('NEXT_NOT_FOUND'); },
}));

vi.mock('@/lib/api/server-fetch', () => ({ fetchViaSelf: vi.fn() }));
const selfFetch = vi.mocked(fetchViaSelf);

const TOKEN = 'lkp-1';
const CODE = '482913';
const RESULT: LoyaltyLookup = {
  phone: PHONE, name: 'Nguyễn Minh Anh', shortName: 'Minh Anh', memberSince: '2025-03', tier: 'vip-vilenser', totalSpend: 6_250_000,
  tiers: TIERS.map((id, i) => ({ id, minSpend: i })), updatedAt: '2026-11-12T02:30:00.000Z',
  next: { tier: 'svip-vilenser', remaining: 3_750_000, benefit: { vi: 'giảm 15%', en: '15% off' } }, progress: 0.25,
};
/** A signed-in member's own result, one tier below the looked-up one. */
const OWN: LoyaltyLookup = {
  ...RESULT, phone: '0912345678', name: 'Nguyễn Thị Mai', shortName: undefined, tier: 'vilenser', totalSpend: 2_150_000,
  next: { tier: 'vip-vilenser', remaining: 2_850_000, benefit: { vi: 'giảm 10%', en: '10% off' } }, updatedAt: '2026-11-12T01:00:00.000Z',
};
const MEMBER = { id: 'u-001', name: OWN.name!, phone: OWN.phone };
const signedOut = () => fail({ code: 'unauthorized', message: 'Sign in' }, 401);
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
    if (path === '/api/auth/logout') return ok(null);
    // The Account Menu's own reads, when a test opens it: its rows work without them.
    if (path === '/api/loyalty' || path === '/api/vouchers') return DOWN();
    throw new Error(`unexpected request: ${path}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return {
    /** What was sent to one address, in order. */
    sent: (path: string) => fetchMock.mock.calls.filter(([to]) => to === path).map(([, init]) => JSON.parse(init.body)),
  };
}

/** Opens the page as the server renders it; `refresh` renders it again, as `router.refresh()` does. */
async function open(locale: Locale = 'vi') {
  const dict = getDictionary(locale);
  const page = async () => (
    <>
      {await LoyaltyPage({ params: Promise.resolve({ locale }) })}
      <AuthPopupMount locale={locale} />
      <ToastHost label={dict.common.notifications} closeLabel={dict.common.close} />
    </>
  );
  const view = render(await page());
  return { dict, t: dict.loyaltyLookup, refresh: async () => view.rerender(await page()) };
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
const noResult = (dict: Dict) => expect(screen.queryByRole('region', { name: dict.loyaltyLookup.result })).not.toBeInTheDocument();
const reloadButton = (dict: Dict) => screen.getByRole('button', { name: dict.loyaltyLookup.reload });
/** Signs out from the Account Menu, through its confirm; the page is then read again. */
async function signOut(dict: Dict) {
  const menu = render(<AccountMenu open onOpenChange={() => {}} locale="vi" dict={dict} />);
  await userEvent.click(await screen.findByRole('button', { name: dict.accountMenu.rows['sign-out'] }));
  const confirm = await screen.findByRole('alertdialog', { name: dict.accountMenu.signOut.title });
  await userEvent.click(within(confirm).getByRole('button', { name: dict.accountMenu.signOut.confirm }));
  await waitFor(() => expect(nav.refresh).toHaveBeenCalled());
  menu.unmount();
}
const greeting = (name: string) => screen.getByRole('heading', { level: 2, name: `Xin chào, ${name}` });

beforeEach(() => {
  resetPopup();
  nav.refresh.mockReset();
  selfFetch.mockReset().mockImplementation(async () => signedOut());
});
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
    expect(region.getByText('0₫', { ignore: '[aria-hidden] *' })).toBeInTheDocument();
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

describe('the result', () => {
  it.each(locales)('says when it was read, on the shop\'s clock, and reloads for the phone shown, keeping focus on the button, in %s', async (locale) => {
    let updatedAt = RESULT.updatedAt;
    const { sent } = network({ lookup: ({ lookupToken }) => (lookupToken ? ok({ ...RESULT, updatedAt }) : UNVERIFIED()) });
    const { dict, t } = await open(locale);
    const line = (at: string) => fill(t.updatedAt, { time: formatTime(at, locale, 'Asia/Ho_Chi_Minh'), date: formatDate(at) });
    await askFor(dict);
    await typeCode(dict);
    await result(dict);
    await popupGone();
    expect(screen.getByText(line(updatedAt))).toBeInTheDocument();
    if (locale === 'vi') expect(line(updatedAt)).toBe('Cập nhật lúc 09:30 · 12/11/2026');

    // Another number half typed: the reload is still for the phone shown, and leaves the field alone.
    await userEvent.clear(phoneField(dict));
    await enter(phoneField(dict), '0909');
    updatedAt = '2026-11-12T03:05:00.000Z';
    await userEvent.click(reloadButton(dict));
    expect(await screen.findByText(line(updatedAt))).toBeInTheDocument();
    expect(sent('/api/loyalty/lookup').at(-1)).toEqual({ phone: PHONE, lookupToken: TOKEN });
    expect(sent('/api/auth/otp/request')).toHaveLength(1);
    expect(reloadButton(dict)).toHaveFocus();
    expect(phoneField(dict)).toHaveValue('0909');
  });

  it('hides the result and asks a new code for the same phone when the unlock has expired at a reload', async () => {
    let live = true;
    const { sent } = network({ lookup: ({ lookupToken }) => (lookupToken && live ? ok(RESULT) : UNVERIFIED()) });
    const { dict } = await open();
    await askFor(dict);
    await typeCode(dict);
    await result(dict);
    await popupGone();
    await userEvent.clear(phoneField(dict));
    live = false;
    await userEvent.click(reloadButton(dict));
    expect(within(await popup(dict)).getByText(/0938 123 123/)).toBeInTheDocument();
    expect(screen.queryByText(RESULT.name!)).not.toBeInTheDocument();
    expect(sent('/api/auth/otp/request')).toEqual([{ identifier: PHONE, purpose: 'lookup' }, { identifier: PHONE, purpose: 'lookup' }]);

    live = true;
    await typeCode(dict);
    await result(dict);
    await popupGone();
    expect(phoneField(dict)).toHaveValue('0938 123 123');
    expect(greeting('Minh Anh')).toHaveFocus();
  });

  it('gives focus to the form when a reload is refused and the new code cannot be sent', async () => {
    let live = true;
    network({ lookup: ({ lookupToken }) => (lookupToken && live ? ok(RESULT) : UNVERIFIED()), send: () => (live ? ok(CHALLENGE) : DOWN()) });
    const { dict } = await open();
    await askFor(dict);
    await typeCode(dict);
    await result(dict);
    await popupGone();
    live = false;
    await userEvent.click(reloadButton(dict));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(dict.auth.code.sendFailed));
    noResult(dict);
    expect(phoneField(dict)).toHaveFocus();
  });

  it.each(locales)('keeps the old figures and says so when a reload fails, until one works, in %s', async (locale) => {
    let down = false;
    network({ lookup: () => (down ? DOWN() : ok(RESULT)) });
    const { dict, t } = await open(locale);
    await askFor(dict);
    await result(dict);
    down = true;
    await userEvent.click(reloadButton(dict));
    expect(await screen.findByText(t.reloadFailed)).toHaveAttribute('role', 'alert');
    expect(screen.getByText(RESULT.name!)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    down = false;
    await userEvent.click(reloadButton(dict));
    await waitFor(() => expect(screen.queryByText(t.reloadFailed)).not.toBeInTheDocument());
  });

  it('sends one reload for a double press', async () => {
    let answer!: (response: Response) => void;
    let first = true;
    const { sent } = network({ lookup: () => (first ? ok(RESULT) : new Promise((resolve) => { answer = resolve; })) });
    const { dict } = await open();
    await askFor(dict);
    await result(dict);
    first = false;
    await userEvent.dblClick(reloadButton(dict));
    expect(sent('/api/loyalty/lookup')).toHaveLength(2);
    await act(async () => answer(ok(RESULT)));
  });
});

describe("a member's own result", () => {
  beforeEach(() => {
    useSessionStore.setState({ user: MEMBER, status: 'authenticated' });
    selfFetch.mockImplementation(async () => ok(OWN));
  });

  it('shows as the page opens, with the form above and focus left alone, from a read that leaves the tier-up notice alone', async () => {
    network();
    const { dict } = await open();
    expect(within(await result(dict)).getByText(OWN.phone)).toBeInTheDocument();
    expect(phoneField(dict)).toHaveValue('');
    expect(document.body).toHaveFocus();
    expect(fetch).not.toHaveBeenCalled();
    // Only `/api/loyalty` spends the notice, and a visit here never reads it.
    expect(selfFetch.mock.calls).toEqual([['/api/loyalty/lookup']]);
  });

  it('needs no code for their own number', async () => {
    const { sent } = network({ lookup: ({ phone }) => (phone === OWN.phone ? ok({ ...OWN, totalSpend: 2_200_000 }) : UNVERIFIED()) });
    const { dict } = await open();
    await askFor(dict, OWN.phone);
    await waitFor(() => expect(greeting(OWN.name!)).toHaveFocus());
    expect(screen.getByText('2.200.000₫')).toBeInTheDocument();
    expect(sent('/api/auth/otp/request')).toEqual([]);
  });

  it("gives way to another number's result after its code, and stays when that pop-up is closed", async () => {
    network();
    const { dict } = await open();
    await askFor(dict);
    await userEvent.click(within(await popup(dict)).getByRole('button', { name: dict.common.close }));
    await popupGone();
    await waitFor(() => expect(submit(dict)).toHaveFocus());
    expect(greeting(OWN.name!)).toBeInTheDocument();

    await userEvent.click(submit(dict));
    await typeCode(dict);
    await waitFor(() => expect(greeting('Minh Anh')).toHaveFocus());
    expect(screen.queryByText(OWN.name!)).not.toBeInTheDocument();
  });

  it('goes, and a code is asked, when the session has ended at a reload', async () => {
    network();
    const { dict } = await open();
    await userEvent.click(reloadButton(dict));
    expect(within(await popup(dict)).getByText(/0912 345 678/)).toBeInTheDocument();
    expect(screen.queryByText(OWN.name!)).not.toBeInTheDocument();
  });

  it("hides another number's result at a reload its unlock no longer allows, and asks a code for that number", async () => {
    let live = true;
    network({ lookup: ({ lookupToken }) => (lookupToken && live ? ok(RESULT) : UNVERIFIED()) });
    const { dict } = await open();
    await askFor(dict);
    await typeCode(dict);
    await waitFor(() => expect(greeting('Minh Anh')).toHaveFocus());
    await popupGone();
    live = false;
    await userEvent.click(reloadButton(dict));
    expect(within(await popup(dict)).getByText(/0938 123 123/)).toBeInTheDocument();
    expect(screen.queryByText(RESULT.name!)).not.toBeInTheDocument();
    expect(screen.getByText(OWN.name!)).toBeInTheDocument();
  });

  it('goes with the session on signing out, and so does a number looked up since', async () => {
    network({ lookup: () => ok(RESULT) });
    const { dict, refresh } = await open();
    await askFor(dict);
    await waitFor(() => expect(greeting('Minh Anh')).toBeInTheDocument());
    await signOut(dict);
    selfFetch.mockImplementation(async () => signedOut());
    await refresh();
    noResult(dict);
    expect(phoneField(dict)).toHaveValue('');
  });

  it('goes when another request finds the session over, and so does a number looked up since', async () => {
    network({ lookup: () => ok(RESULT) });
    const { dict, refresh } = await open();
    await askFor(dict);
    await waitFor(() => expect(greeting('Minh Anh')).toBeInTheDocument());
    vi.stubGlobal('fetch', vi.fn(async () => signedOut()));
    await act(async () => { await apiRequest('/api/vouchers'); });
    expect(nav.refresh).toHaveBeenCalledOnce();
    selfFetch.mockImplementation(async () => signedOut());
    await refresh();
    // By text: the sign-in pop-up this opens hides the page behind it from a query by role.
    for (const { name } of [RESULT, OWN]) expect(screen.queryByText(name!)).not.toBeInTheDocument();
    expect(document.querySelector('[data-slot="spend-panel"]')).toBeNull();
  });

  it('reads nothing again when the first session check finds nobody signed in', async () => {
    useSessionStore.setState({ user: null, status: 'unknown' });
    await open();
    act(() => useSessionStore.getState().setUser(null));
    expect(nav.refresh).not.toHaveBeenCalled();
  });

  it('appears on signing in from this page', async () => {
    useSessionStore.setState({ user: null, status: 'anonymous' });
    selfFetch.mockImplementation(async () => signedOut());
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok({ user: MEMBER })));
    const { dict, refresh } = await open();
    noResult(dict);
    act(() => openAuth('sign-in'));
    await signInThroughPopup('vi', MEMBER.phone);
    expect(nav.refresh).toHaveBeenCalledOnce();
    selfFetch.mockImplementation(async () => ok(OWN));
    await refresh();
    expect(greeting(OWN.name!)).toBeInTheDocument();
  });

  it("is where the Account Menu's tier card leads, also from another number's result", async () => {
    const card = { tier: OWN.tier, tiers: [...TIERS], next: { tier: OWN.next!.tier, remaining: OWN.next!.remaining }, topTierBenefit: 'x' };
    vi.stubGlobal('fetch', vi.fn(async (path: string) => {
      if (path === '/api/loyalty') return ok({ member: card });
      if (path === '/api/vouchers') return ok({ counts: { available: 0 } });
      return ok(RESULT);
    }));
    const { dict, refresh } = await open();
    await askFor(dict);
    await waitFor(() => expect(greeting('Minh Anh')).toBeInTheDocument());

    const menu = render(<AccountMenu open onOpenChange={() => {}} locale="vi" dict={dict} />);
    const link = await screen.findByRole('link', { name: new RegExp(formatPrice(OWN.next!.remaining, 'VND', 'vi')) });
    expect(resolveRoute(SEGMENT_ROOT, pathSegments(link.getAttribute('href')!, { stripLocale: true }))).toEqual({ viaDynamic: false });
    expect(link).toHaveAttribute('href', '/vi/loyalty');
    menu.unmount();
    // Followed, the address is read again, here as from any other page.
    selfFetch.mockImplementation(async () => ok({ ...OWN, updatedAt: '2026-11-12T04:00:00.000Z' }));
    await refresh();
    expect(greeting(OWN.name!)).toBeInTheDocument();
  });

  it('goes on signing out, also when the page could not read it and their number was typed instead', async () => {
    selfFetch.mockImplementation(async () => DOWN());
    network({ lookup: () => ok(OWN) });
    const { dict, refresh } = await open();
    await askFor(dict, OWN.phone);
    await waitFor(() => expect(greeting(OWN.name!)).toBeInTheDocument());
    await signOut(dict);
    selfFetch.mockImplementation(async () => signedOut());
    await refresh();
    noResult(dict);
  });

  it('says so when signing in from this page cannot read it, in place of a number looked up before', async () => {
    selfFetch.mockImplementation(async () => signedOut());
    network({ lookup: () => ok(RESULT) });
    const { dict, t, refresh } = await open();
    await askFor(dict);
    await result(dict);
    selfFetch.mockImplementation(async () => DOWN());
    await refresh();
    expect(screen.getByRole('alert')).toHaveTextContent(t.failed);
    noResult(dict);
  });

  it.each(locales)('leaves the form, says so and logs it when it cannot be read, in %s', async (locale) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    selfFetch.mockImplementation(async () => DOWN());
    const { dict, t } = await open(locale);
    expect(log).toHaveBeenCalledExactlyOnceWith('Loyalty own result read failed', expect.any(Error));
    expect(screen.getByRole('alert')).toHaveTextContent(t.failed);
    noResult(dict);
    expect(submit(dict)).toBeEnabled();
  });
});

describe('the spend panel', () => {
  it.each(locales.flatMap((locale) => TIERS.map((tier, i) => [locale, tier, TIERS[i + 1]] as const)))('%s, %s: reads out the total, the tier and the message, not the medals', async (locale, tier, above) => {
    const next = above && { tier: above, remaining: 1_234_000, benefit: { vi: 'giảm 15%', en: '15% off' } };
    const topTierBenefit = { vi: 'Giảm 15% mọi đơn hàng', en: '15% off every order' };
    selfFetch.mockImplementation(async () => ok({ ...RESULT, tier, next, progress: next && 0.25, topTierBenefit: next ? undefined : topTierBenefit }));
    const { dict, t } = await open(locale);
    const panel = document.querySelector<HTMLElement>('[data-slot="spend-panel"]')!;
    const track = panel.querySelector<HTMLElement>('[data-slot="spend-track"]')!;
    // Every tier's name and minimum spend is drawn, out of a screen reader's way.
    for (const { id, minSpend } of RESULT.tiers) expect(track).toHaveTextContent(`${dict.tiers[id]}${formatPrice(minSpend, 'VND', locale)}`);
    expect(track).toHaveAttribute('aria-hidden', 'true');

    const isHeard = (el: Element) => !el.closest('[aria-hidden="true"]');
    const heard = [...panel.querySelectorAll('p')].filter(isHeard).map((p) => p.textContent);
    const tierLine = fill(dict.accountMenu.topTier, { tier: dict.tiers[tier] });
    expect(heard).toEqual([
      t.totalSpend, formatPrice(RESULT.totalSpend, 'VND', locale), tierLine,
      next ? fill(t.toNext, { amount: formatPrice(next.remaining, 'VND', locale), tier: dict.tiers[next.tier], benefit: next.benefit[locale] }) : topTierBenefit[locale],
    ]);
    expect(within(panel).queryAllByRole('img')).toEqual([]);
  });
});
