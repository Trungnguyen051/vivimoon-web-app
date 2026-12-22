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

const { GET, POST } = await import('./route');
const { PATCH, DELETE } = await import('./[id]/route');
const { signSession } = await import('@/lib/auth/cookie');
const { ADDRESS_LIMIT } = await import('@/lib/api/schemas/account');
const { resetMockAddressesState } = await import('@/lib/api/resources/account/mock');

const ADDRESS = {
  recipient: 'Test User',
  phone: '0909000000',
  line1: '1 Test St',
  ward: 'Ward 1',
  province: 'Hồ Chí Minh',
};

function req(body: unknown, method = 'POST'): Request {
  return new Request('http://localhost/api/account/addresses', {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function params(id: string) {
  return { params: Promise.resolve({ id }) };
}

function signIn(userId = 'u-001') { jar.set('vivimoon_session', signSession(userId)); }

describe('account address routes', () => {
  beforeEach(() => { jar.clear(); resetMockAddressesState(); });

  it('401s every operation without a session', async () => {
    expect((await GET()).status).toBe(401);
    expect((await POST(req(ADDRESS))).status).toBe(401);
    expect((await PATCH(req({ isDefault: true }, 'PATCH'), params('addr-seed-1'))).status).toBe(401);
    expect((await DELETE(req({}, 'DELETE'), params('addr-seed-1'))).status).toBe(401);
  });

  it('lists the seeded addresses for the signed-in user', async () => {
    signIn();
    const body = await (await GET()).json();
    expect(body.data.limit).toBe(ADDRESS_LIMIT);
    expect(body.data.addresses).toHaveLength(2);
    expect(body.data.addresses.find((a: { id: string }) => a.id === 'addr-seed-1').isDefault).toBe(true);
  });

  it('adds an address as the default when asked, unsetting the previous one', async () => {
    signIn();
    const body = await (await POST(req({ ...ADDRESS, isDefault: true }))).json();
    expect(body.data.addresses.filter((a: { isDefault: boolean }) => a.isDefault)).toEqual([expect.objectContaining({ line1: ADDRESS.line1 })]);
  });

  it('adds an address, not yet default when one already exists', async () => {
    signIn();
    const body = await (await POST(req(ADDRESS))).json();
    expect(body.data.addresses).toHaveLength(3);
    expect(body.data.addresses[2].isDefault).toBe(false);
  });

  it('makes a brand-new account\'s first address the default', async () => {
    signIn('u-fresh');
    const body = await (await POST(req(ADDRESS))).json();
    expect(body.data.addresses).toEqual([expect.objectContaining({ isDefault: true })]);
  });

  it('edits address fields without touching default status', async () => {
    signIn();
    const body = await (await PATCH(req({ line1: '99 New St' }, 'PATCH'), params('addr-seed-2'))).json();
    const edited = body.data.addresses.find((a: { id: string }) => a.id === 'addr-seed-2');
    expect(edited.line1).toBe('99 New St');
    expect(edited.isDefault).toBe(false);
  });

  it('marks a different address as default, unsetting the previous one', async () => {
    signIn();
    const body = await (await PATCH(req({ isDefault: true }, 'PATCH'), params('addr-seed-2'))).json();
    expect(body.data.addresses.find((a: { id: string }) => a.id === 'addr-seed-1').isDefault).toBe(false);
    expect(body.data.addresses.find((a: { id: string }) => a.id === 'addr-seed-2').isDefault).toBe(true);
  });

  it('answers the default first on every read, the others in the order they were added', async () => {
    signIn();
    const firstIds = async (response: Response) => (await response.json()).data.addresses.map((a: { id: string }) => a.id);
    const added = await (await POST(req(ADDRESS))).json();
    const newId = added.data.addresses[2].id;
    expect(added.data.addresses.map((a: { isDefault: boolean }) => a.isDefault)).toEqual([true, false, false]);
    expect(await firstIds(await PATCH(req({ isDefault: true }, 'PATCH'), params(newId)))).toEqual([newId, 'addr-seed-1', 'addr-seed-2']);
    expect(await firstIds(await GET())).toEqual([newId, 'addr-seed-1', 'addr-seed-2']);
    expect(await firstIds(await POST(req({ ...ADDRESS, isDefault: true })))).toHaveLength(4);
    expect((await (await GET()).json()).data.addresses[0].line1).toBe(ADDRESS.line1);
  });

  it('404s patching an address that does not belong to anyone', async () => {
    signIn();
    expect((await PATCH(req({ isDefault: true }, 'PATCH'), params('addr-nope'))).status).toBe(404);
  });

  it('deletes a non-default address, leaving the default untouched', async () => {
    signIn();
    const body = await (await DELETE(req({}, 'DELETE'), params('addr-seed-2'))).json();
    expect(body.data.addresses).toHaveLength(1);
    expect(body.data.addresses[0]).toEqual(expect.objectContaining({ id: 'addr-seed-1', isDefault: true }));
  });

  it('refuses deleting the default address, leaving the list as it was', async () => {
    signIn();
    const res = await DELETE(req({}, 'DELETE'), params('addr-seed-1'));
    expect(res.status).toBe(409);
    expect((await (await GET()).json()).data.addresses).toHaveLength(2);
  });

  it('refuses one address more than the limit', async () => {
    signIn();
    const { data } = await (await GET()).json();
    for (let i = data.addresses.length; i < data.limit; i++) expect((await POST(req(ADDRESS))).status).toBe(200);
    expect((await POST(req(ADDRESS))).status).toBe(409);
  });

  it('404s deleting an address that does not exist', async () => {
    signIn();
    expect((await DELETE(req({}, 'DELETE'), params('addr-nope'))).status).toBe(404);
  });
});
