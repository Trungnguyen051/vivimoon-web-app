import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { LOCK_MS, MAX_TRIES, mockAuth, resetMockAuthState } from './mock';
import { users } from '@/content/mock';
import { mockLoyalty, resetMockLoyaltyState } from '@/lib/api/resources/loyalty/mock';
import { mockOrders, resetMockOrdersState } from '@/lib/api/resources/orders/mock';

describe('mockAuth', () => {
  beforeEach(() => { resetMockAuthState(); });

  // The welcome dialog opens for any user without `onboardedAt`. The mock's state is
  // in memory and resets on every dev reload or serverless cold start, so a seeded
  // member without it would be "welcomed" again and again.
  it('treats the seeded members as long since onboarded', async () => {
    for (const { phone, password } of users) {
      const user = await mockAuth.login({ identifier: phone, password: password! });
      expect(user.onboardedAt, phone).toBeTruthy();
    }
  });

  it('logs in with a known phone and password', async () => {
    const user = await mockAuth.login({ identifier: '0912345678', password: 'vivimoon123' });
    expect(user.name).toBe('Nguyễn Thị Mai');
  });

  it('logs in by email as well as phone', async () => {
    const user = await mockAuth.login({ identifier: 'mai@example.vn', password: 'vivimoon123' });
    expect(user.id).toBe('u-001');
  });

  it('rejects a wrong password', async () => {
    await expect(mockAuth.login({ identifier: '0912345678', password: 'nope' })).rejects.toThrow(/invalid/i);
  });

  it('rejects an unknown identifier with the same message as a wrong password', async () => {
    // Identical wording both ways, so the form cannot be used to enumerate accounts.
    const unknown = await mockAuth.login({ identifier: '0900000000', password: 'x' }).catch((e) => e.message);
    const wrong = await mockAuth.login({ identifier: '0912345678', password: 'x' }).catch((e) => e.message);
    expect(unknown).toBe(wrong);
  });

  it('registers into a pending signup: a challenge, and no account yet', async () => {
    const c = await mockAuth.register({ phone: '0911111111', name: 'Mới', password: 'abcdefg1' });
    expect(c.devCode).toMatch(/^\d{6}$/);
    await expect(mockAuth.login({ identifier: '0911111111', password: 'abcdefg1' })).rejects.toThrow(/invalid/i);
  });

  it('creates the account only when the signup challenge is verified', async () => {
    const c = await mockAuth.register({ phone: '+84911111112', name: 'Mới', password: 'abcdefg1' });
    const result = await mockAuth.verifyOtp({ otpId: c.otpId, code: c.devCode! });
    expect(result.kind === 'session' && result.user.phone).toBe('0911111112');
    expect((await mockAuth.login({ identifier: '0911111112', password: 'abcdefg1' })).name).toBe('Mới');
  });

  it('verifying a challenge creates the account submitted with that challenge, not a later registration for the same phone', async () => {
    const a = await mockAuth.register({ phone: '0911111114', name: 'A', password: 'password-A1' });
    await mockAuth.register({ phone: '0911111114', name: 'B', password: 'password-B1' });
    await mockAuth.verifyOtp({ otpId: a.otpId, code: a.devCode! });
    expect((await mockAuth.login({ identifier: '0911111114', password: 'password-A1' })).name).toBe('A');
    await expect(mockAuth.login({ identifier: '0911111114', password: 'password-B1' })).rejects.toThrow(/invalid/i);
  });

  it('a resend (registering again) verifies with the same details', async () => {
    await mockAuth.register({ phone: '0911111113', name: 'Mới', password: 'abcdefg1' });
    const again = await mockAuth.register({ phone: '0911111113', name: 'Mới', password: 'abcdefg1' });
    expect((await mockAuth.verifyOtp({ otpId: again.otpId, code: again.devCode! })).kind).toBe('session');
  });

  it('a bare signup OTP for a pending phone carries no registration and cannot create the account', async () => {
    await mockAuth.register({ phone: '0911111115', name: 'Victim', password: 'abcdefg1' });
    const bare = await mockAuth.requestOtp({ identifier: '0911111115', purpose: 'signup' });
    await expect(mockAuth.verifyOtp({ otpId: bare.otpId, code: bare.devCode! })).rejects.toThrow();
  });

  it('a signup code never signs in to an existing account', async () => {
    const bare = await mockAuth.requestOtp({ identifier: '0912345678', purpose: 'signup' });
    await expect(mockAuth.verifyOtp({ otpId: bare.otpId, code: bare.devCode! })).rejects.toThrow();
  });

  it('a second pending signup for a phone that got verified meanwhile cannot create a duplicate', async () => {
    const first = await mockAuth.register({ phone: '0911111116', name: 'A', password: 'password-A1' });
    const second = await mockAuth.register({ phone: '0911111116', name: 'B', password: 'password-B1' });
    await mockAuth.verifyOtp({ otpId: first.otpId, code: first.devCode! });
    await expect(mockAuth.verifyOtp({ otpId: second.otpId, code: second.devCode! })).rejects.toThrow();
  });

  it('refuses to register a phone already in use, in either form', async () => {
    await expect(mockAuth.register({ phone: '0912345678', name: 'Dup', password: 'abcdefg1' })).rejects.toThrow(/already/i);
    await expect(mockAuth.register({ phone: '+84912345678', name: 'Dup', password: 'abcdefg1' })).rejects.toThrow(/already/i);
  });

  it('signs in with the +84 form of a phone registered in 0-prefixed form', async () => {
    const user = await mockAuth.login({ identifier: '+84912345678', password: 'vivimoon123' });
    expect(user.id).toBe('u-001');
  });

  it('issues an OTP challenge carrying a dev code in mock mode', async () => {
    const c = await mockAuth.requestOtp({ identifier: '0912345678', purpose: 'reset' });
    expect(c.otpId).toBeTruthy();
    expect(c.devCode).toMatch(/^\d{6}$/);
  });


  it('verifies a reset OTP into a reset token', async () => {
    const c = await mockAuth.requestOtp({ identifier: '0912345678', purpose: 'reset' });
    const result = await mockAuth.verifyOtp({ otpId: c.otpId, code: c.devCode! });
    expect(result.kind).toBe('reset');
  });

  it('verifies a signup OTP into a session', async () => {
    const c = await mockAuth.requestOtp({ identifier: '0912345678', purpose: 'login' });
    const result = await mockAuth.verifyOtp({ otpId: c.otpId, code: c.devCode! });
    expect(result.kind).toBe('session');
  });

  it('answers a wrong code with the tries left, counting down to a burnt challenge the right code no longer opens', async () => {
    const c = await mockAuth.requestOtp({ identifier: '0912345678', purpose: 'reset' });
    const wrong = c.devCode === '000000' ? '111111' : '000000';
    for (let triesLeft = MAX_TRIES - 1; triesLeft >= 0; triesLeft--) {
      await expect(mockAuth.verifyOtp({ otpId: c.otpId, code: wrong })).rejects.toMatchObject({ code: 'wrong_code', details: { triesLeft } });
    }
    await expect(mockAuth.verifyOtp({ otpId: c.otpId, code: c.devCode! })).rejects.toThrow(/invalid|expired/i);
  });

  it('still accepts the right code after fewer than five wrong ones', async () => {
    const c = await mockAuth.requestOtp({ identifier: '0912345678', purpose: 'login' });
    const wrong = c.devCode === '000000' ? '111111' : '000000';
    for (let i = 0; i < 4; i++) {
      await expect(mockAuth.verifyOtp({ otpId: c.otpId, code: wrong })).rejects.toThrow();
    }
    expect((await mockAuth.verifyOtp({ otpId: c.otpId, code: c.devCode! })).kind).toBe('session');
  });

  it('consumes an OTP so it cannot be replayed', async () => {
    const c = await mockAuth.requestOtp({ identifier: '0912345678', purpose: 'reset' });
    await mockAuth.verifyOtp({ otpId: c.otpId, code: c.devCode! });
    await expect(mockAuth.verifyOtp({ otpId: c.otpId, code: c.devCode! })).rejects.toThrow(/invalid|expired/i);
  });

  it('resets a password and lets the new one log in', async () => {
    const c = await mockAuth.requestOtp({ identifier: '0912345678', purpose: 'reset' });
    const result = await mockAuth.verifyOtp({ otpId: c.otpId, code: c.devCode! });
    if (result.kind !== 'reset') throw new Error('expected a reset token');
    await mockAuth.resetPassword({ resetToken: result.resetToken, newPassword: 'brandnew1' });
    const user = await mockAuth.login({ identifier: '0912345678', password: 'brandnew1' });
    expect(user.id).toBe('u-001');
  });
});

// What the sign-in pop-up shows, the mock answers; the pop-up counts nothing (ADR-0030, ADR-0035).
describe('mockAuth answers for the pop-up', () => {
  const T0 = new Date('2026-12-01T10:00:00.000Z');
  beforeEach(() => { resetMockAuthState(); vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(T0); });
  afterEach(() => { vi.useRealTimers(); });

  const wrongLogin = (identifier = '0912345678') => mockAuth.login({ identifier, password: 'wrong-pw1' });

  it('answers a wrong password with the tries left, then locks the phone for 15 minutes on the fifth', async () => {
    for (let triesLeft = MAX_TRIES - 1; triesLeft > 0; triesLeft--) {
      await expect(wrongLogin()).rejects.toMatchObject({ code: 'wrong_credentials', details: { triesLeft } });
    }
    await expect(wrongLogin()).rejects.toMatchObject({ code: 'rate_limited', details: { lockedUntil: new Date(T0.getTime() + LOCK_MS).toISOString() } });
  });

  it('refuses even the right password while locked, and lets it in once the lock runs out', async () => {
    for (let i = 0; i < MAX_TRIES; i++) await wrongLogin().catch(() => {});
    await expect(mockAuth.login({ identifier: '0912345678', password: 'vivimoon123' })).rejects.toMatchObject({ code: 'rate_limited' });
    vi.setSystemTime(T0.getTime() + LOCK_MS + 1);
    expect((await mockAuth.login({ identifier: '0912345678', password: 'vivimoon123' })).id).toBe('u-001');
  });

  it('counts per phone, however it is written, and an unknown phone the same way', async () => {
    await wrongLogin('0912345678').catch(() => {});
    await expect(wrongLogin('+84912345678')).rejects.toMatchObject({ code: 'wrong_credentials', details: { triesLeft: MAX_TRIES - 2 } });
    await expect(wrongLogin('0987654321')).rejects.toMatchObject({ code: 'wrong_credentials', details: { triesLeft: MAX_TRIES - 1 } });
    await expect(wrongLogin('0900000000')).rejects.toMatchObject({ code: 'wrong_credentials', details: { triesLeft: MAX_TRIES - 1 } });
  });

  it('starts the count afresh after a successful sign-in', async () => {
    await wrongLogin().catch(() => {});
    await mockAuth.login({ identifier: '0912345678', password: 'vivimoon123' });
    await expect(wrongLogin()).rejects.toMatchObject({ code: 'wrong_credentials', details: { triesLeft: MAX_TRIES - 1 } });
  });

  it('answers a sign-up for a phone that has an account with its own code', async () => {
    await expect(mockAuth.register({ phone: '0912345678', name: 'Dup', password: 'abcdefg1' })).rejects.toMatchObject({ code: 'phone_registered' });
  });

  it('holds sign-up and a new password to the password rule', async () => {
    await expect(mockAuth.register({ phone: '0911111117', name: 'Mới', password: 'abcdefgh' })).rejects.toMatchObject({ code: 'validation_failed', details: { field: 'password' } });
    const c = await mockAuth.requestOtp({ identifier: '0912345678', purpose: 'reset' });
    const result = await mockAuth.verifyOtp({ otpId: c.otpId, code: c.devCode! });
    if (result.kind !== 'reset') throw new Error('expected a reset token');
    await expect(mockAuth.resetPassword({ resetToken: result.resetToken, newPassword: '12345678' })).rejects.toMatchObject({ code: 'validation_failed', details: { field: 'newPassword' } });
  });

  it('sends by Zalo unless SMS is asked for, and names the channel used', async () => {
    expect((await mockAuth.requestOtp({ identifier: '0912345678', purpose: 'reset' })).channel).toBe('zalo');
    expect((await mockAuth.requestOtp({ identifier: '0912345678', purpose: 'reset', channel: 'sms' })).channel).toBe('sms');
    expect((await mockAuth.register({ phone: '0911111118', name: 'Mới', password: 'abcdefg1' })).channel).toBe('zalo');
    expect((await mockAuth.register({ phone: '0911111118', name: 'Mới', password: 'abcdefg1', channel: 'sms' })).channel).toBe('sms');
  });

  it('locks sending for a phone for 15 minutes after five codes, sign-up codes included', async () => {
    await mockAuth.register({ phone: '0911111119', name: 'Mới', password: 'abcdefg1' });
    for (let i = 1; i < MAX_TRIES; i++) await mockAuth.requestOtp({ identifier: '0911111119', purpose: 'signup', channel: 'sms' });
    await expect(mockAuth.requestOtp({ identifier: '+84911111119', purpose: 'signup' })).rejects.toMatchObject({ code: 'rate_limited', details: { lockedUntil: new Date(T0.getTime() + LOCK_MS).toISOString() } });
    await expect(mockAuth.register({ phone: '0911111119', name: 'Mới', password: 'abcdefg1' })).rejects.toMatchObject({ code: 'rate_limited' });
    expect((await mockAuth.requestOtp({ identifier: '0912345678', purpose: 'reset' })).otpId).toBeTruthy(); // another phone
    vi.setSystemTime(T0.getTime() + LOCK_MS + 1);
    expect((await mockAuth.requestOtp({ identifier: '0911111119', purpose: 'signup' })).otpId).toBeTruthy();
  });

  it('answers a reset code request for a phone with no account with its own code', async () => {
    await expect(mockAuth.requestOtp({ identifier: '0900000000', purpose: 'reset' })).rejects.toMatchObject({ code: 'no_account' });
  });

  it('refuses a new password equal to the old one, and the reset token survives it', async () => {
    const c = await mockAuth.requestOtp({ identifier: '0912345678', purpose: 'reset' });
    const result = await mockAuth.verifyOtp({ otpId: c.otpId, code: c.devCode! });
    if (result.kind !== 'reset') throw new Error('expected a reset token');
    await expect(mockAuth.resetPassword({ resetToken: result.resetToken, newPassword: 'vivimoon123' })).rejects.toMatchObject({ code: 'same_password' });
    expect((await mockAuth.resetPassword({ resetToken: result.resetToken, newPassword: 'brandnew1' })).id).toBe('u-001');
  });

  it('has a member with a short name, "Minh Anh"', async () => {
    const user = await mockAuth.login({ identifier: '0901234567', password: 'vivimoon123' });
    expect(user.shortName).toBe('Minh Anh');
    expect(user.name).not.toBe(user.shortName);
  });
});

// The backend does these when a phone is verified; the mock stands in for it (ADR-0028).
describe('mockAuth.verifyOtp follow-on steps', () => {
  beforeEach(() => { resetMockAuthState(); resetMockLoyaltyState(); resetMockOrdersState(); });
  afterEach(() => { vi.restoreAllMocks(); });

  const PHONE = '0900000042';
  const guestOrder = () => mockOrders.place({
    lines: [{ lineKey: 'l1', variantId: 'p-aqua-daily-30', quantity: 1, purchaseUnit: 'single', rx: { sph: -2.5 } }],
    address: { recipient: 'Mới', phone: PHONE, line1: '1 Le Loi', ward: 'Ben Nghe', district: 'District 1', province: 'Ho Chi Minh City', label: 'home' },
    paymentMethod: 'cod', notificationChannel: 'zalo',
  }, null);

  async function signUp() {
    const { otpId, devCode } = await mockAuth.register({ phone: PHONE, name: 'Mới', password: 'abcdefg1' });
    const result = await mockAuth.verifyOtp({ otpId, code: devCode! });
    if (result.kind !== 'session') throw new Error('expected a session');
    return result.user;
  }

  it('claims the Held Points and joins the guest orders of the phone it verified (ADR-0024, ADR-0026)', async () => {
    const order = await guestOrder();
    const user = await signUp();
    expect((await mockLoyalty.get(user.id)).balance).toBe(order.totals.pointsToEarn);
    expect(order.totals.pointsToEarn).toBeGreaterThan(0);
    expect((await mockOrders.list(user.id)).map((o) => o.id)).toEqual([order.id]);
  });

  it('claims nothing twice: a later OTP sign-in finds no Held Points left', async () => {
    const order = await guestOrder();
    const user = await signUp();
    const { otpId, devCode } = await mockAuth.requestOtp({ identifier: PHONE, purpose: 'login' });
    await mockAuth.verifyOtp({ otpId, code: devCode! });
    expect((await mockLoyalty.get(user.id)).balance).toBe(order.totals.pointsToEarn);
  });

  it('still signs in when both follow-on steps fail', async () => {
    vi.spyOn(mockLoyalty, 'claimHeld').mockRejectedValue(new Error('ledger down'));
    vi.spyOn(mockOrders, 'joinGuestOrders').mockRejectedValue(new Error('orders down'));
    expect((await signUp()).name).toBe('Mới');
  });

  it('still joins the guest orders when claiming Held Points fails', async () => {
    const order = await guestOrder();
    vi.spyOn(mockLoyalty, 'claimHeld').mockRejectedValue(new Error('ledger down'));
    const user = await signUp();
    expect((await mockOrders.list(user.id)).map((o) => o.id)).toEqual([order.id]);
  });

  it('leaves a reset challenge alone: it signs no one in', async () => {
    const claim = vi.spyOn(mockLoyalty, 'claimHeld');
    const { otpId, devCode } = await mockAuth.requestOtp({ identifier: '0912345678', purpose: 'reset' });
    expect((await mockAuth.verifyOtp({ otpId, code: devCode! })).kind).toBe('reset');
    expect(claim).not.toHaveBeenCalled();
  });
});
