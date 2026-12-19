import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales } from '@/lib/i18n/config';
import { atWidth } from '@/tests/at-width';
import { NEW_PHONE, PHONE, open, renderPopup, resetPopup, toast } from '@/tests/auth-popup';
import { AUTH_STEPS, CLOSING_FAILS, openAuth, useAuthStore } from './auth-store';

/**
 * The pop-up's container and store (spec #343): opening, moving between steps, the close rules
 * and focus. Each step has its own test file beside this one, sharing `tests/auth-popup.tsx`.
 */
const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router, usePathname: () => '/vi' }));

beforeEach(() => {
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
