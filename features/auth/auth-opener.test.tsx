import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getURLFromRedirectError } from 'next/dist/client/components/redirect';
import { isRedirectError } from 'next/dist/client/components/redirect-error';
import { homePath, locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useSessionStore } from '@/features/session/session-store';
import { ToastHost } from '@/features/toast/toast-host';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import SignInPage from '@/app/[locale]/(auth)/sign-in/page';
import SignUpPage from '@/app/[locale]/(auth)/sign-up/page';
import ForgotPasswordPage from '@/app/[locale]/(auth)/forgot-password/page';
import { useAuthStore } from './auth-store';
import { AuthPopup } from './auth-popup';
import { AuthOpener } from './auth-opener';
import { OPENER_STEPS, type OpenerStep } from './opener';

/**
 * The three old addresses, followed through their real pages to Home and the opener there
 * (spec #343, "Entry points"; ADR 0030).
 */
const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', async (orig) => ({
  ...(await orig<typeof import('next/navigation')>()),
  useRouter: () => router,
  // The app router keeps this in step with the address; jsdom has no router, so it reads the address.
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const PAGES: Record<OpenerStep, typeof SignInPage> = {
  'sign-in': SignInPage,
  'sign-up': SignUpPage,
  'forgot-password': ForgotPasswordPage,
};

/** The step's heading, which names the dialog. */
const HEADING: Record<OpenerStep, (dict: ReturnType<typeof getDictionary>) => string> = {
  'sign-in': (dict) => dict.auth.signInTitle,
  'sign-up': (dict) => dict.auth.signUp.title,
  'forgot-password': (dict) => dict.auth.forgot.title,
};

/** Where the old address's page sends the visitor. */
async function follow(locale: string, step: OpenerStep, query: Record<string, string> = {}): Promise<string> {
  try {
    await PAGES[step]({ params: Promise.resolve({ locale }), searchParams: Promise.resolve(query) });
  } catch (error) {
    if (isRedirectError(error)) return getURLFromRedirectError(error);
    throw error;
  }
  throw new Error(`/${locale}/${step} did not redirect`);
}

/** Lands on `href` and mounts what the locale layout mounts there: the pop-up, its opener and the toast host. */
function land(href: string, locale: Locale) {
  window.history.replaceState(null, '', href);
  const dict = getDictionary(locale);
  render(
    <>
      <AuthPopup locale={locale} dict={dict.auth} shared={dict} closeLabel={dict.common.close} />
      <AuthOpener />
      <ToastHost label={dict.common.notifications} closeLabel={dict.common.close} />
    </>,
  );
  return dict;
}

const address = () => `${window.location.pathname}${window.location.search}`;

beforeEach(() => {
  router.push.mockReset();
  router.refresh.mockReset();
  useAuthStore.setState({ isOpen: false, step: 'sign-in', phone: undefined, next: undefined });
  useSessionStore.setState({ user: null, status: 'anonymous' });
});
afterEach(() => {
  window.history.replaceState(null, '', '/');
  vi.unstubAllGlobals();
});

describe('an old sign-in address', () => {
  it('is still a route the router finds, so old links keep resolving', () => {
    for (const step of OPENER_STEPS) expect(resolveRoute(SEGMENT_ROOT, pathSegments(`/vi/${step}`, { stripLocale: true }))).not.toBeNull();
  });

  describe.each(locales)('in %s', (locale) => {
    it.each(OPENER_STEPS)('/%s lands on Home with the pop-up open on that step, and no query left', async (step) => {
      const href = await follow(locale, step);
      expect(new URL(href, 'https://x.test').pathname).toBe(homePath(locale));

      const dict = land(href, locale);
      expect(await screen.findByRole('dialog')).toHaveAccessibleName(HEADING[step](dict));
      expect(address()).toBe(homePath(locale));
    });

    it.each(OPENER_STEPS)('/%s carries next to the pop-up', async (step) => {
      land(await follow(locale, step, { next: `/${locale}/cart` }), locale);
      await screen.findByRole('dialog');
      expect(useAuthStore.getState()).toMatchObject({ step, next: `/${locale}/cart` });
      expect(address()).toBe(homePath(locale));
    });
  });

  it.each(['', '?auth=new-password', '?auth=otp&next=/vi/cart'])('opens nothing on Home with "%s", which no old address sends', async (query) => {
    land(`${homePath('vi')}${query}`, 'vi');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('next from an old address', () => {
  const USER = { id: 'u-003', name: 'Phạm Minh Anh', phone: '0901234567' };
  const ok = (data: unknown) => new Response(JSON.stringify({ ok: true, data }), { headers: { 'content-type': 'application/json' } });

  async function signIn(next: string) {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok({ user: USER })));
    const dict = land(await follow('vi', 'sign-in', { next }), 'vi');
    await screen.findByRole('dialog');
    await userEvent.type(screen.getByLabelText(dict.auth.phone), USER.phone);
    await userEvent.type(screen.getByLabelText(dict.auth.password), 'vivimoon123');
    await userEvent.click(screen.getByRole('button', { name: dict.auth.submitSignIn }));
    await waitFor(() => expect(useSessionStore.getState().status).toBe('authenticated'));
  }

  it('is honoured after signing in, for an address on this site', async () => {
    await signIn('/vi/account/orders');
    expect(router.push).toHaveBeenCalledWith('/vi/account/orders');
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it.each(['https://evil.example/vi', '//evil.example/vi', '/\\evil.example/vi'])('is ignored for an address off this site: %s', async (next) => {
    await signIn(next);
    expect(router.refresh).toHaveBeenCalledOnce();
    expect(router.push).not.toHaveBeenCalled();
  });
});
