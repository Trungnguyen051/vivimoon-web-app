import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { SignInForm } from './sign-in-form';

const push = vi.fn();
let search = '';
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(search),
}));

// The real dictionary, not a stub: a partial literal would not satisfy
// Dictionary['auth'], and using the real copy catches drift between the
// dictionary and what the form renders.
const dict = getDictionary('en').auth;

function ok(data: unknown) {
  return new Response(JSON.stringify({ ok: true, data }), {
    status: 200, headers: { 'content-type': 'application/json' },
  });
}

beforeEach(() => { push.mockReset(); search = ''; });
afterEach(() => { vi.unstubAllGlobals(); });

// Phone and password sign-in is the pop-up's now, and its tests moved with it
// (`features/auth/auth-popup.test.tsx`, spec #343). What stays is what only this old page has,
// until #354 deletes it.
describe('SignInForm', () => {
  it.each([['Google', '/api/auth/google'], ['Apple', '/api/auth/apple']])(
    'signs in with %s and follows ?next', async (name, path) => {
      search = 'next=/en/orders';
      const fetchMock = vi.fn().mockResolvedValue(ok({ user: { id: 'u1', name: 'Mai', phone: '' } }));
      vi.stubGlobal('fetch', fetchMock);
      render(<SignInForm locale="en" dict={dict} />);
      await userEvent.click(screen.getByRole('button', { name: `Continue with ${name}` }));
      await waitFor(() => expect(push).toHaveBeenCalledWith('/en/orders'));
      expect(fetchMock.mock.calls[0][0]).toBe(path);
    },
  );
});
