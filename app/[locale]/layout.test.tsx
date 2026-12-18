import { afterEach, describe, it, expect, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { locales } from '@/lib/i18n/config';
import LocaleLayout from './layout';
import HomePage from './home/page';

const nav = vi.hoisted(() => ({ pathname: '/vi' }));
vi.mock('next/navigation', async (orig) => ({
  ...(await orig<typeof import('next/navigation')>()),
  usePathname: () => nav.pathname,
}));

// Each piece the layout mounts is stood in for by its name, so the test reads what the layout puts on screen.
const { stub } = vi.hoisted(() => ({ stub: (name: string) => () => <div data-testid={name} /> }));
vi.mock('@/components/layout/announcement-bar', () => ({ AnnouncementBar: stub('bar') }));
vi.mock('@/components/layout/header', () => ({ Header: stub('header') }));
vi.mock('@/components/layout/footer', () => ({ Footer: stub('footer') }));
vi.mock('@/features/session/session-sync', () => ({ SessionSync: stub('session-sync') }));
vi.mock('@/features/session/welcome-dialog', () => ({ WelcomeDialog: stub('welcome-dialog') }));
vi.mock('@/components/commerce/comparison-tray', () => ({ ComparisonTray: stub('comparison-tray') }));
vi.mock('@/components/commerce/mini-cart', () => ({ MiniCart: stub('mini-cart') }));

const shell = ['bar', 'header', 'welcome-dialog', 'comparison-tray', 'mini-cart'];

async function renderAt(locale: string, pathname: string) {
  nav.pathname = pathname;
  render(await LocaleLayout({ children: <p data-testid="page" />, params: Promise.resolve({ locale }) }));
}

describe('LocaleLayout', () => {
  afterEach(() => { nav.pathname = '/vi'; });

  it.each(locales)('shows only the page and the footer on Home in %s (the session sync renders nothing)', async (locale) => {
    await renderAt(locale, `/${locale}/home`);
    expect(screen.getByTestId('page')).toBeInTheDocument();
    expect(screen.getByTestId('footer')).toBeInTheDocument();
    for (const id of shell) expect(screen.queryByTestId(id)).not.toBeInTheDocument();
  });

  it.each(locales)('wraps the real Home page in %s with the footer and nothing else of the shell (#337)', async (locale) => {
    nav.pathname = `/${locale}/home`;
    const page = await HomePage({ params: Promise.resolve({ locale }) });
    render(await LocaleLayout({ children: page, params: Promise.resolve({ locale }) }));
    expect(screen.getAllByRole('link')).toHaveLength(2);
    expect(screen.getByTestId('footer')).toBeInTheDocument();
    for (const id of shell) expect(screen.queryByTestId(id)).not.toBeInTheDocument();
  });

  it.each(locales)('puts the footer straight under the page on Home in %s, and keeps the gap above it elsewhere', async (locale) => {
    await renderAt(locale, `/${locale}/home`);
    expect(document.querySelector('[data-footer-gap]')).toBeNull();
    cleanup();
    await renderAt(locale, `/${locale}/stores`);
    const gap = document.querySelector('[data-footer-gap]');
    expect(gap?.nextElementSibling).toBe(screen.getByTestId('footer'));
  });

  it.each(locales.flatMap((l) => ['/cart', '/checkout', '/checkout/qr/VVM-ABC', '/checkout/success'].map((p) => `/${l}${p}`)))(
    'shows the whole shell on %s',
    async (pathname) => {
      await renderAt(pathname.split('/')[1], pathname);
      for (const id of ['page', 'footer', ...shell]) expect(screen.getByTestId(id)).toBeInTheDocument();
    },
  );
});
