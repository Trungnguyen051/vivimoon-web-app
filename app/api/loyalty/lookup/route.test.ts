import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
  }),
}));

process.env.AUTH_COOKIE_SECRET = 'test-secret';

const { GET: own, POST: lookup } = await import('./route');
const { GET: member } = await import('../route');
const { POST: otpRequest } = await import('@/app/api/auth/otp/request/route');
const { POST: otpVerify } = await import('@/app/api/auth/otp/verify/route');
const { signSession } = await import('@/lib/auth/cookie');
const { accountByPhone, LOOKUP_TTL_MS, resetMockAuthState } = await import('@/lib/api/resources/auth/mock');
const { addSpend, mockLoyalty, resetMockLoyaltyState } = await import('@/lib/api/resources/loyalty/mock');
const { mockOrders, ordersToward, resetMockOrdersState } = await import('@/lib/api/resources/orders/mock');
const { loyaltyClubSchema, loyaltyLookupSchema, TIERS } = await import('@/lib/api/schemas/loyalty');
const { users } = await import('@/content/mock');

/** The thresholds the design draws (1007:3380). */
const MIN_SPEND = { thuong: 0, vilenser: 1_500_000, 'vip-vilenser': 5_000_000, 'svip-vilenser': 10_000_000 };
/** The seeded guest phone, a member's, and one nobody has used. */
const GUEST = '0938123123';
const MEMBER = { id: 'u-001', phone: '0912345678' };
const UNKNOWN = '0977000111';

const post = (body: unknown) => new Request('http://localhost/api', { method: 'POST', body: JSON.stringify(body) });
const ask = async (phone: string, lookupToken?: string) => {
  const res = await lookup(post({ phone, lookupToken }));
  return { status: res.status, body: await res.json() };
};
/** Asks for a code and verifies it, as the page does. */
async function unlock(phone: string) {
  const sent = await (await otpRequest(post({ identifier: phone, purpose: 'lookup' }))).json();
  return (await (await otpVerify(post({ otpId: sent.data.otpId, code: sent.data.devCode }))).json()).data;
}
const read = async (phone: string) => loyaltyLookupSchema.parse((await ask(phone, (await unlock(phone)).lookupToken)).body.data);

beforeEach(() => {
  jar.clear();
  resetMockAuthState();
  resetMockLoyaltyState();
  resetMockOrdersState();
});
afterEach(() => vi.useRealTimers());

describe('POST /api/loyalty/lookup', () => {
  it('refuses a phone nobody proved with the same answer for a member, a guest with orders and an unknown number', async () => {
    const answers = await Promise.all([MEMBER.phone, GUEST, UNKNOWN].map((phone) => ask(phone)));
    expect(answers[0]).toMatchObject({ status: 403, body: { ok: false, error: { code: 'phone_unverified' } } });
    expect(answers[1]).toEqual(answers[0]);
    expect(answers[2]).toEqual(answers[0]);
  });

  it('refuses what is not a Vietnamese phone', async () => {
    for (const phone of ['', '12345', 'mai@example.vn']) expect((await ask(phone)).body.error).toMatchObject({ code: 'validation_failed', field: 'phone' });
  });

  it.each([MEMBER.phone, GUEST, UNKNOWN])('sends a lookup code to %s, and verifying it sets no session, makes no account and joins no order', async (phone) => {
    const account = accountByPhone(phone);
    const owners = ordersToward(phone).map((o) => o.userId);
    const join = vi.spyOn(mockOrders, 'joinGuestOrders');
    expect(await unlock(phone)).toEqual({ kind: 'lookup', lookupToken: expect.any(String) });
    expect(jar.size).toBe(0);
    expect(accountByPhone(phone)).toEqual(account);
    expect(ordersToward(phone).map((o) => o.userId)).toEqual(owners);
    expect(join).not.toHaveBeenCalled();
    join.mockRestore();
  });

  it('opens only the phone the code was for, more than once, in either way of writing it', async () => {
    const { lookupToken } = await unlock(GUEST);
    expect((await ask(GUEST, lookupToken)).status).toBe(200);
    expect((await ask(`+84${GUEST.slice(1)}`, lookupToken)).body.data.phone).toBe(GUEST);
    expect((await ask(MEMBER.phone, lookupToken)).body.error.code).toBe('phone_unverified');
    expect((await ask(GUEST, 'made-up')).body.error.code).toBe('phone_unverified');
  });

  it('closes again after 30 minutes', async () => {
    expect(LOOKUP_TTL_MS).toBe(30 * 60 * 1000);
    vi.useFakeTimers({ toFake: ['Date'] });
    const { lookupToken } = await unlock(GUEST);
    vi.setSystemTime(Date.now() + LOOKUP_TTL_MS - 1);
    expect((await ask(GUEST, lookupToken)).status).toBe(200);
    vi.setSystemTime(Date.now() + 1);
    expect((await ask(GUEST, lookupToken)).body.error.code).toBe('phone_unverified');
  });

  it("answers the member's own phone without a code, and still asks one for another", async () => {
    jar.set('vivimoon_session', signSession(MEMBER.id));
    expect((await ask(MEMBER.phone)).body.data).toMatchObject({ phone: MEMBER.phone, name: 'Nguyễn Thị Mai', tier: 'vilenser', totalSpend: 2_150_000 });
    expect((await ask(GUEST)).body.error.code).toBe('phone_unverified');
  });

  it('draws the frames for the seeded phone', async () => {
    const result = await read(GUEST);
    expect(result).toMatchObject({ phone: GUEST, name: 'Nguyễn Minh Anh', shortName: 'Minh Anh', memberSince: '2025-03', tier: 'vip-vilenser', totalSpend: 6_250_000 });
    expect(result.next).toEqual({
      tier: 'svip-vilenser', remaining: 3_750_000,
      benefit: {
        vi: 'giảm 15% mọi đơn và được tặng 01 đôi lens 6 tháng vào tháng sinh nhật',
        en: '15% off every order and 01 free pair of 6-month lenses in your birthday month',
      },
    });
    expect(result.progress).toBe(0.25);
  });

  it('is Thường, 0₫ and the phone only before a first delivered order', async () => {
    const result = await read(UNKNOWN);
    expect(result).toMatchObject({ phone: UNKNOWN, tier: 'thuong', totalSpend: 0, next: { tier: 'vilenser', remaining: 1_500_000 } });
    for (const field of ['name', 'shortName', 'memberSince']) expect(result).not.toHaveProperty(field);
  });

  it('reads every tier from the one tier list, the top one with its benefit line and nothing left to reach', async () => {
    for (const [i, tier] of TIERS.entries()) {
      resetMockLoyaltyState();
      if (MIN_SPEND[tier]) addSpend(UNKNOWN, MIN_SPEND[tier]);
      const result = await read(UNKNOWN);
      expect(result.tier).toBe(tier);
      expect(result.tiers).toEqual(TIERS.map((id) => ({ id, minSpend: MIN_SPEND[id] })));
      expect(result.next?.tier).toBe(TIERS[i + 1]);
      expect(result.progress).toBe(TIERS[i + 1] ? 0 : undefined);
      expect(result.topTierBenefit).toEqual(TIERS[i + 1] ? undefined : { vi: expect.any(String), en: expect.any(String) });
    }
  });

  it('says what the club table says, for every tier: its threshold, and what the next tier gives', async () => {
    const table = loyaltyClubSchema.parse(await mockLoyalty.club()).tiers;
    // The words of the table as drawn (1007:3034).
    expect(table).toEqual([
      { id: 'thuong', minSpend: 0, discountPercent: 0, birthdayOffer: { kind: 'general' } },
      { id: 'vilenser', minSpend: 1_500_000, discountPercent: 5, birthdayOffer: { kind: 'percent', percent: 20 } },
      { id: 'vip-vilenser', minSpend: 5_000_000, discountPercent: 10, birthdayOffer: { kind: 'percent', percent: 50 } },
      { id: 'svip-vilenser', minSpend: 10_000_000, discountPercent: 15, birthdayOffer: { kind: 'free' } },
    ]);
    for (const [i, row] of table.entries()) {
      resetMockLoyaltyState();
      if (row.minSpend) addSpend(UNKNOWN, row.minSpend);
      const result = await read(UNKNOWN);
      expect(result.tier).toBe(row.id);
      expect(result.tiers).toEqual(table.map(({ id, minSpend }) => ({ id, minSpend })));
      const next = table[i + 1];
      if (!next) {
        expect(result.topTierBenefit).toEqual({
          vi: 'Giảm 15% mọi đơn hàng · Miễn phí 1 đôi lens dịp sinh nhật',
          en: '15% off every order · 1 free pair of lenses for your birthday',
        });
        continue;
      }
      expect(result.next).toMatchObject({ tier: next.id, remaining: next.minSpend - row.minSpend });
      const { vi, en } = result.next!.benefit;
      expect(vi).toContain(`giảm ${next.discountPercent}% mọi đơn`);
      expect(en).toContain(`${next.discountPercent}% off every order`);
      expect(vi).toContain(next.birthdayOffer.kind === 'percent' ? `giảm ${next.birthdayOffer.percent}% cho 01 đôi lens` : 'được tặng 01 đôi lens');
      expect(en).toContain(next.birthdayOffer.kind === 'percent' ? `${next.birthdayOffer.percent}% off 01 pair of 6-month lenses` : '01 free pair of 6-month lenses');
    }
  });

  it("takes a guest's name from the latest order's recipient and the month from the first delivered one", async () => {
    const place = (recipient: string) => mockOrders.place({
      lines: [{ lineKey: 'l1', variantId: 'p-aqua-daily-30', quantity: 1, purchaseUnit: 'single', rx: { sph: -2.5 } }],
      address: { recipient, phone: '0901112223', line1: '1 Lê Lợi', ward: 'Bến Nghé', province: 'Hồ Chí Minh' },
      loyaltyPhone: UNKNOWN, shippingOptionId: 'standard', paymentMethod: 'cod',
    } as unknown as Parameters<typeof mockOrders.place>[0], null);
    vi.useFakeTimers({ toFake: ['Date'] });
    // 1 September in Vietnam, still August in UTC.
    vi.setSystemTime('2026-08-31T18:00:00.000Z');
    const first = await place('Lê Thu Hà');
    ordersToward(UNKNOWN)[0].status = 'shipped';
    await mockOrders.received(first.id);
    vi.setSystemTime('2026-10-05T08:00:00.000Z');
    await place('Lê Hà');
    expect(await read(UNKNOWN)).toMatchObject({ name: 'Lê Hà', memberSince: '2026-09', totalSpend: first.totals.total });
  });
});

describe('GET /api/loyalty/lookup', () => {
  it.each(users.map((u) => [u.id, u.phone]))('answers member %s with the result their own phone gives, with no phone and no code sent', async (id, phone) => {
    jar.set('vivimoon_session', signSession(id));
    const answer = await (await own()).json();
    const asked = (await ask(phone)).body.data;
    expect(loyaltyLookupSchema.parse(answer.data)).toEqual({ ...asked, updatedAt: answer.data.updatedAt });
    expect(answer.data.phone).toBe(phone);
  });

  it('refuses a visitor, and a session whose account is gone', async () => {
    const visitor = await own();
    expect([visitor.status, (await visitor.json()).error.code]).toEqual([401, 'unauthorized']);
    jar.set('vivimoon_session', signSession('u-gone'));
    expect((await (await own()).json()).error.code).toBe('unauthorized');
  });
});

it('neither lookup read carries or spends the tier-up notice: it stays with the Account Menu', async () => {
  jar.set('vivimoon_session', signSession(MEMBER.id));
  addSpend(MEMBER.phone, MIN_SPEND['vip-vilenser']);
  for (const answer of [await (await own()).json(), (await ask(MEMBER.phone)).body]) {
    expect(answer.data.tier).toBe('vip-vilenser');
    expect(JSON.stringify(answer)).not.toContain('tierUp');
  }
  expect((await (await member()).json()).data.member.tierUp).toBe('vip-vilenser');
});
