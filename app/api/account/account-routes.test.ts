import { describe, it, expect, beforeEach, vi } from 'vitest';

const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string) => { jar.set(name, value); },
    delete: (name: string) => { jar.delete(name); },
  }),
}));

process.env.AUTH_COOKIE_SECRET = 'test-secret';

const { GET, PATCH, DELETE } = await import('./route');
const { todayIso } = await import('@/lib/utils/format');
const { signSession } = await import('@/lib/auth/cookie');
const { resetMockAuthState } = await import('@/lib/api/resources/auth/mock');

function patch(body: unknown): Request {
  return new Request('http://localhost/api/account', {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function del(body?: unknown): Request {
  return new Request('http://localhost/api/account', {
    method: 'DELETE',
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function signIn(userId = 'u-001') { jar.set('vivimoon_session', signSession(userId)); }

describe('account routes', () => {
  beforeEach(() => { jar.clear(); resetMockAuthState(); });

  it('401s GET without a session', async () => {
    const res = await GET();
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe('unauthorized');
  });

  it('401s PATCH without a session', async () => {
    expect((await PATCH(patch({ name: 'X' }))).status).toBe(401);
  });

  it('returns the signed-in user', async () => {
    signIn();
    const body = await (await GET()).json();
    expect(body.data.id).toBe('u-001');
    expect(body.data.name).toBe('Nguyễn Thị Mai');
  });

  it('never returns the password', async () => {
    signIn();
    expect(JSON.stringify(await (await GET()).json())).not.toContain('vivimoon123');
  });

  it('updates the name', async () => {
    signIn();
    const body = await (await PATCH(patch({ name: 'Mai Nguyễn' }))).json();
    expect(body.data.name).toBe('Mai Nguyễn');
  });

  it.each(['X', 'A'.repeat(51)])('refuses a name of the wrong length (%#) saying the range', async (name) => {
    signIn();
    const res = await PATCH(patch({ name }));
    expect(res.status).toBe(400);
    expect(JSON.stringify(await res.json())).toContain('Use 2 to 50 characters');
  });

  it('rejects an invalid email', async () => {
    signIn();
    const res = await PATCH(patch({ email: 'not-an-email' }));
    expect(res.status).toBe(400);
    expect((await res.json()).error.field).toBe('email');
  });

  it('rejects an empty patch', async () => {
    signIn();
    expect((await PATCH(patch({}))).status).toBe(400);
  });

  it('ignores an attempt to change the phone', async () => {
    signIn();
    const body = await (await PATCH(patch({ name: 'Mai', phone: '0999999999' }))).json();
    expect(body.data.phone).toBe('0912345678');
  });

  it('409s an email change to an email another account already uses', async () => {
    signIn();
    const res = await PATCH(patch({ email: 'linh@example.vn' }));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatchObject({ code: 'conflict', field: 'email' });
  });

  it('lets an account keep its own email', async () => {
    const { users } = await import('@/content/mock');
    signIn();
    expect((await PATCH(patch({ email: users[0].email }))).status).toBe(200);
  });

  it('400s a new password that breaks the password rule', async () => {
    signIn();
    for (const password of ['abcdefgh', '12345678']) {
      const res = await PATCH(patch({ password, currentPassword: 'vivimoon123' }));
      expect(res.status, password).toBe(400);
      expect((await res.json()).error.field, password).toBe('password');
    }
  });

  it('401s a new password sent without the current one', async () => {
    signIn();
    const res = await PATCH(patch({ password: 'brandnew1' }));
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe('wrong_credentials');
  });

  it('lets an account with no password set its first one without a current one', async () => {
    const { mockAuth } = await import('@/lib/api/resources/auth/mock');
    const { users } = await import('@/content/mock');
    // No seed lacks a password, so one is added for this reset only.
    users.push({ id: 'u-nopass', phone: '', email: 'lan@example.vn', name: 'Lan', createdAt: '2026-01-15T09:00:00.000Z' });
    resetMockAuthState();
    users.pop();
    expect((await mockAuth.getUserById('u-nopass'))?.hasPassword).toBe(false);
    signIn('u-nopass');
    const res = await PATCH(patch({ password: 'brandnew1' }));
    expect(res.status).toBe(200);
    expect((await res.json()).data.hasPassword).toBe(true);
    expect((await mockAuth.login({ identifier: 'lan@example.vn', password: 'brandnew1' })).id).toBe('u-nopass');
  });

  it('answers a wrong current password as wrong_credentials, so the client does not read an ended session (#430)', async () => {
    signIn();
    const res = await PATCH(patch({ password: 'brandnew1', currentPassword: 'wrongwrong' }));
    expect(res.status).toBe(401);
    const { error } = await res.json();
    expect(error.code).toBe('wrong_credentials');
    expect(error.triesLeft).toBe(4);
  });

  it('answers the fifth wrong current password, and any after it, with the lock', async () => {
    signIn();
    for (let i = 0; i < 4; i++) await PATCH(patch({ password: 'brandnew1', currentPassword: 'wrongwrong' }));
    for (const currentPassword of ['wrongwrong', 'vivimoon123']) {
      const res = await PATCH(patch({ password: 'brandnew1', currentPassword }));
      expect(res.status).toBe(429);
      const { error } = await res.json();
      expect(error.code).toBe('rate_limited');
      expect(error.lockedUntil).toBeTruthy();
    }
  });

  it('shares the sign-in tally: the wrong tries lock sign-in too, and a right change clears them', async () => {
    const { mockAuth } = await import('@/lib/api/resources/auth/mock');
    signIn();
    await PATCH(patch({ password: 'brandnew1', currentPassword: 'wrongwrong' }));
    await expect(mockAuth.login({ identifier: '0912345678', password: 'wrongwrong' })).rejects.toMatchObject({ details: { triesLeft: 3 } });
    expect((await PATCH(patch({ password: 'brandnew1', currentPassword: 'vivimoon123' }))).status).toBe(200);
    await expect(mockAuth.login({ identifier: '0912345678', password: 'wrongwrong' })).rejects.toMatchObject({ details: { triesLeft: 4 } });
  });

  it('409s a new password equal to the current one as same_password', async () => {
    signIn();
    const res = await PATCH(patch({ password: 'vivimoon123', currentPassword: 'vivimoon123' }));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatchObject({ code: 'same_password', field: 'password' });
  });

  it('changes the password given the right current password', async () => {
    signIn();
    const res = await PATCH(patch({ password: 'brandnew1', currentPassword: 'vivimoon123' }));
    expect(res.status).toBe(200);
    const { mockAuth } = await import('@/lib/api/resources/auth/mock');
    expect((await mockAuth.login({ identifier: '0912345678', password: 'brandnew1' })).id).toBe('u-001');
  });

  it('401s a tampered session cookie', async () => {
    jar.set('vivimoon_session', 'u-001.deadbeef');
    expect((await GET()).status).toBe(401);
  });

  it('round-trips gender and Default Rx', async () => {
    signIn();
    const fields = { gender: 'female', defaultRx: { left: -2.25, right: -3 } };
    expect((await (await PATCH(patch(fields))).json()).data).toMatchObject(fields);
    expect((await (await GET()).json()).data).toMatchObject(fields);
  });

  it.each([{ left: 1, right: -1 }, { left: -1, right: 0.5 }, { left: -1.1, right: -1 }])('rejects Default Rx %j', async (defaultRx) => {
    signIn();
    expect((await PATCH(patch({ defaultRx }))).status).toBe(400);
  });

  describe('the birthday is saved once (#428)', () => {
    it('says a saved birthday is locked, and one never saved is not', async () => {
      signIn();
      expect((await (await GET()).json()).data).toMatchObject({ dob: '1998-04-12', dobLocked: true });
      signIn('u-002');
      expect((await (await GET()).json()).data.dobLocked).toBeFalsy();
    });

    it('locks the birthday on its first save and refuses a second change, keeping the first', async () => {
      signIn('u-002');
      const first = await (await PATCH(patch({ dob: '2000-01-31' }))).json();
      expect(first.data).toMatchObject({ dob: '2000-01-31', dobLocked: true });

      const second = await PATCH(patch({ name: 'Linh', dob: '2001-02-01' }));
      expect(second.status).toBe(409);
      expect((await second.json()).error).toMatchObject({ code: 'conflict', field: 'dob' });
      const after = (await (await GET()).json()).data;
      expect(after.dob).toBe('2000-01-31');
      expect(after.name).toBe('Trần Khánh Linh'); // the refused patch changed nothing
    });

    it('refuses a birthday after today with a validation error, and the birthday stays unlocked', async () => {
      signIn('u-002');
      const tomorrow = new Date(Date.now() + 2 * 864e5).toLocaleDateString('en-CA');
      const res = await PATCH(patch({ dob: tomorrow }));
      expect(res.status).toBe(400);
      expect((await res.json()).error).toMatchObject({ code: 'validation_failed', message: 'Birthday cannot be after today' });
      expect((await (await GET()).json()).data.dobLocked).toBeFalsy();
      expect((await PATCH(patch({ dob: todayIso() }))).status).toBe(200);
    });

    it('accepts the saved day again, so a form that sends every field is not refused', async () => {
      signIn();
      expect((await PATCH(patch({ dob: '1998-04-12', name: 'Mai' }))).status).toBe(200);
    });
  });

  it('401s DELETE without a session', async () => {
    expect((await DELETE(del())).status).toBe(401);
  });

  it('DELETE removes the user and the session no longer resolves', async () => {
    signIn();
    const res = await DELETE(del({ currentPassword: 'vivimoon123' }));
    expect(res.status).toBe(200);
    expect(jar.has('vivimoon_session')).toBe(false);
    signIn(); // a stale cookie for the deleted user
    expect((await GET()).status).toBe(404);
  });

  it('DELETE refuses without the current password and keeps the account', async () => {
    signIn();
    expect((await DELETE(del())).status).toBe(401);
    expect((await DELETE(del({ currentPassword: 'wrong' }))).status).toBe(401);
    expect(jar.has('vivimoon_session')).toBe(true);
    expect((await GET()).status).toBe(200);
  });
});
