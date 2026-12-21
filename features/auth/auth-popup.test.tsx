import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useSessionStore } from '@/features/session/session-store';
import { atWidth } from '@/tests/at-width';
import { NEW_PHONE, PHONE, PopupAndToasts, open, renderPopup, resetPopup, toast } from '@/tests/auth-popup';
import { AUTH_STEPS, CLOSING_FAILS, openAuth, useAuthStore } from './auth-store';

/**
 * The pop-up's container and store (spec #343): opening, moving between steps, the close rules
 * and focus. Each step has its own test file beside this one, sharing `tests/auth-popup.tsx`.
 */
const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn(), pathname: '/vi' }));
vi.mock('next/navigation', () => ({ useRouter: () => router, usePathname: () => router.pathname }));

beforeEach(() => {
  router.pathname = '/vi';
  router.push.mockReset();
  router.refresh.mockReset();
  resetPopup();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the auth store', () => {
  it('names the seven steps of the spec', () => {
    expect(AUTH_STEPS).toEqual(['sign-in', 'sign-up', 'otp', 'complete-profile', 'welcome', 'forgot-password', 'new-password']);
  });

  it('opens on a step with a phone and a next, and closes', () => {
    openAuth('sign-up', { phone: PHONE, next: '/vi/orders' });
    expect(useAuthStore.getState()).toMatchObject({ isOpen: true, step: 'sign-up', phone: PHONE, next: '/vi/orders' });
    useAuthStore.getState().close();
    expect(useAuthStore.getState().isOpen).toBe(false);
  });
});

describe('the auth store moving between steps', () => {
  it('keeps next, remembers the step it left, and goes back there', () => {
    openAuth('sign-up', { next: '/vi/orders' });
    useAuthStore.getState().go('otp', { phone: NEW_PHONE });
    expect(useAuthStore.getState()).toMatchObject({ step: 'otp', from: 'sign-up', phone: NEW_PHONE, next: '/vi/orders' });
    useAuthStore.getState().back();
    expect(useAuthStore.getState()).toMatchObject({ step: 'sign-up', next: '/vi/orders' });
  });
});

describe('closing', () => {
  it.each(locales)('closes by X with the red toast, stays on the page, and reopens empty, in %s', async (locale) => {
    const dict = renderPopup(locale);
    open('sign-in');
    await userEvent.type(screen.getByLabelText(dict.auth.phone), PHONE);
    await userEvent.type(screen.getByLabelText(dict.auth.password), 'vivimoon123');
    await userEvent.click(screen.getByRole('button', { name: dict.common.close }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('alert')).toHaveTextContent(dict.auth.signInFailed);
    expect(router.push).not.toHaveBeenCalled();
    expect(router.refresh).not.toHaveBeenCalled();

    open('sign-in');
    expect(screen.getByLabelText(dict.auth.phone)).toHaveValue('');
    expect(screen.getByLabelText(dict.auth.password)).toHaveValue('');
  });

  it('closes by Esc on desktop, with the red toast', async () => {
    const dict = renderPopup();
    open('sign-in');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(toast()).toMatchObject({ open: true, toast: { tone: 'error', message: dict.auth.signInFailed } });
  });

  it('stays open on Esc on mobile, where only X closes it', async () => {
    atWidth(false);
    const dict = renderPopup();
    open('sign-in');
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(toast().open).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: dict.common.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it.each([true, false])('never closes on the backdrop (desktop: %s)', async (desktop) => {
    atWidth(desktop);
    renderPopup();
    open('sign-in');
    await userEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(toast().open).toBe(false);
  });

  it('closes quietly for a member already signed in, who opened the forgot-password step from "Đổi mật khẩu" (#430)', async () => {
    renderPopup();
    useSessionStore.setState({ user: { id: 'u-001', name: 'Mai', phone: PHONE }, status: 'authenticated' });
    open('forgot-password');
    await userEvent.click(screen.getByRole('button', { name: getDictionary('vi').common.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(toast().open).toBe(false);
  });

  it('shows the red toast only at the steps where the account does not exist yet', () => {
    expect(Object.entries(CLOSING_FAILS).filter(([, fails]) => fails).map(([step]) => step)).toEqual(
      AUTH_STEPS.filter((step) => step !== 'complete-profile' && step !== 'welcome'),
    );
  });
});

describe('focus', () => {
  it('stays inside the pop-up and returns to what opened it', async () => {
    const dict = renderPopup();
    const opener = document.body.appendChild(document.createElement('button'));
    opener.addEventListener('click', () => openAuth('sign-in'));
    await userEvent.click(opener);
    const dialog = await screen.findByRole('dialog');

    // Past the last control and back round: Base UI's focus guards send focus back inside.
    for (let i = 0; i < 12; i++) {
      await userEvent.tab();
      await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
    }
    await userEvent.click(screen.getByRole('button', { name: dict.common.close }));
    await waitFor(() => expect(opener).toHaveFocus());
    opener.remove();
  });
});

describe('a page change', () => {
  /** The pop-up on `from`; then the address moves to `to`, by Back or a link, and the layout renders again. */
  function moveTo(view: ReturnType<typeof render>, to: string) {
    router.pathname = to;
    view.rerender(<PopupAndToasts locale="vi" />);
  }

  it.each(['sign-in', 'sign-up', 'forgot-password'] as const)('closes the pop-up open at %s quietly: no red toast, and no move to leaveTo (story 9, ADR 0030)', async (step) => {
    const view = render(<PopupAndToasts locale="vi" />);
    open(step, { leaveTo: '/vi/home' });
    moveTo(view, '/vi/about');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(useAuthStore.getState().isOpen).toBe(false);
    expect(toast().open).toBe(false);
    expect(router.push).not.toHaveBeenCalled();
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it('leaves a pop-up opened on the page it lands on open (the account frame, the opener on Home)', () => {
    const view = render(<PopupAndToasts locale="vi" />);
    moveTo(view, '/vi/account');
    open('sign-in', { leaveTo: '/vi/home' });
    moveTo(view, '/vi/account');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('closes quietly by a legal link, as the shopper reads on', async () => {
    const dict = renderPopup();
    open('sign-in', { leaveTo: '/vi/home' });
    await userEvent.click(screen.getByRole('link', { name: dict.auth.legal.terms }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(toast().open).toBe(false);
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe('leaveTo', () => {
  it('goes there on a failing close', async () => {
    const dict = renderPopup();
    open('sign-in', { leaveTo: '/vi/home' });
    await userEvent.click(screen.getByRole('button', { name: dict.common.close }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/vi/home'));
  });

  it.each(['//evil.example/vi', 'https://evil.example/vi', 'javascript:alert(1)', '/\\evil.example/vi'])(
    'is taken only as an address on this site, as next is: %s',
    async (leaveTo) => {
      const dict = renderPopup();
      open('sign-in', { leaveTo });
      await userEvent.click(screen.getByRole('button', { name: dict.common.close }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(toast().open).toBe(true);
      expect(router.push).not.toHaveBeenCalled();
    },
  );
});
