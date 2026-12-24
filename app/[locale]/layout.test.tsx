import { useEffect } from 'react';
import { afterEach, describe, it, expect, onTestFinished, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import { defaultLocale, homePath, locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { showToast } from '@/features/toast/toast-store';
import { answerConsent, CONSENT_KEY } from '@/lib/analytics/consent';
import { queued } from '@/tests/analytics-queue';
import { resetToasts } from '@/tests/toasts';
import { openAuth, useAuthStore } from '@/features/auth/auth-store';
import { useCartStore } from '@/features/cart/cart-store';
import { siteMetadata } from '@/lib/seo/page-metadata';
import { search } from '@/lib/api/resources/search';
import LocaleLayout, { generateMetadata } from './layout';
import HomePage from './home/page';

// Next's compiler makes the fonts; here there is none.
vi.mock('next/font/local', () => ({ default: () => ({ variable: 'font' }) }));
const nav = vi.hoisted(() => ({ pathname: '/vi' }));
vi.mock('next/navigation', async (orig) => ({
  ...(await orig<typeof import('next/navigation')>()),
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  // jsdom has no app router to keep this in step with the address, so it reads the address.
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

// Each piece the layout mounts is stood in for by its name, so the test reads what the layout puts on screen.
const { stub } = vi.hoisted(() => ({ stub: (name: string) => () => <div data-testid={name} /> }));
vi.mock('@/components/layout/announcement-bar', () => ({ AnnouncementBar: stub('bar') }));
const header = vi.hoisted(() => vi.fn<(props: { opening: unknown }) => React.ReactNode>(() => <div data-testid="header" />));
vi.mock('@/components/layout/header', () => ({ Header: header }));
vi.mock('@/components/layout/footer', () => ({ Footer: stub('footer') }));
vi.mock('@/features/session/session-sync', () => ({ SessionSync: stub('session-sync') }));

const shell = ['bar', 'header'];

/** The layout draws `<html>` itself, so it is rendered into the document and not into a `<div>`. */
const renderDocument = (ui: React.ReactNode) => render(ui, { container: document });

async function renderAt(locale: string, pathname: string) {
  nav.pathname = pathname;
  return renderDocument(await LocaleLayout({ children: <p data-testid="page" />, params: Promise.resolve({ locale }) }));
}

describe('the root layout', () => {
  it.each(locales)('names the language in <html lang> in %s', async (locale) => {
    await renderAt(locale, `/${locale}/stores`);
    expect(document.documentElement).toHaveAttribute('lang', locale);
  });

  // Without it the page's smooth scrolling carries over a page change, and a shorter page opens at its end (#573).
  it('has Next open a new page at its top at once', async () => {
    await renderAt('vi', '/vi/stores');
    expect(document.documentElement).toHaveAttribute('data-scroll-behavior', 'smooth');
  });

  // Google's tag, script and preload link alike. jsdom loads neither.
  const googleTags = () => [...document.querySelectorAll('script, link')].filter((tag) => /google/i.test(tag.outerHTML));

  it('asks Google for nothing and queues nothing without a measurement ID', async () => {
    onTestFinished(() => void vi.unstubAllEnvs());
    vi.stubEnv('NEXT_PUBLIC_GA_ID', '');
    await renderAt('vi', '/vi/stores');
    expect(googleTags()).toEqual([]);
    expect(window.dataLayer).toBeUndefined();
  });

  it('asks to measure visits before anything else on the page (#552)', async () => {
    onTestFinished(() => void vi.unstubAllEnvs());
    vi.stubEnv('NEXT_PUBLIC_GA_ID', 'G-TEST');
    await renderAt('vi', '/vi/stores');
    expect(document.body.firstElementChild).toHaveTextContent(getDictionary('vi').consent.question);
    expect(googleTags()).toEqual([]);
  });

  it('draws the document with the fonts, the saved cart loaded and, when it has an id and a yes, analytics', async () => {
    answerConsent('granted');
    onTestFinished(() => {
      localStorage.removeItem(CONSENT_KEY);
      vi.unstubAllEnvs();
      delete window.dataLayer;
      googleTags().forEach((tag) => tag.remove());
    });
    useCartStore.setState({ hydrated: false });
    vi.stubEnv('NEXT_PUBLIC_GA_ID', 'G-TEST');
    await renderAt('vi', '/vi/stores');
    expect(document.documentElement).toHaveClass('font');
    expect(googleTags().map((tag) => tag.getAttribute('src') ?? tag.getAttribute('href'))).toContain('https://www.googletagmanager.com/gtag/js?id=G-TEST');
    document.title = 'Vivimoon'; // Next writes it; the page view waits for it
    await waitFor(() => expect(queued().filter(([, name]) => name === 'page_view')).toHaveLength(1));
    await waitFor(() => expect(useCartStore.getState().hydrated).toBe(true));
  });

  it.each(locales)("gives the site's title and description in %s, the default ones under no language", async (locale) => {
    expect(await generateMetadata({ params: Promise.resolve({ locale }) })).toEqual(siteMetadata(locale));
    expect(await generateMetadata({ params: Promise.resolve({ locale: 'images' }) })).toEqual(siteMetadata(defaultLocale));
  });
});

describe('LocaleLayout', () => {
  afterEach(() => {
    nav.pathname = '/vi';
    useAuthStore.setState({ isOpen: false });
  });

  it.each(locales)('shows only the page and the footer on Home in %s (the session sync renders nothing)', async (locale) => {
    await renderAt(locale, `/${locale}/home`);
    expect(screen.getByTestId('page')).toBeInTheDocument();
    expect(screen.getByTestId('footer')).toBeInTheDocument();
    for (const id of shell) expect(screen.queryByTestId(id)).not.toBeInTheDocument();
  });

  it.each(locales)('wraps the real Home page in %s with the footer and nothing else of the shell (#337)', async (locale) => {
    nav.pathname = `/${locale}/home`;
    const page = await HomePage({ params: Promise.resolve({ locale }) });
    renderDocument(await LocaleLayout({ children: page, params: Promise.resolve({ locale }) }));
    expect(screen.getAllByRole('link')).toHaveLength(2);
    expect(screen.getByTestId('footer')).toBeInTheDocument();
    for (const id of shell) expect(screen.queryByTestId(id)).not.toBeInTheDocument();
  });

  it.each(locales.flatMap((l) => [`/${l}/home`, `/${l}/stores`]))('puts the footer straight under the page on %s (#576)', async (pathname) => {
    await renderAt(pathname.split('/')[1], pathname);
    expect(screen.getByRole('main').nextElementSibling).toBe(screen.getByTestId('footer'));
  });

  it.each(locales.flatMap((l) => ['/cart', '/checkout', '/checkout/qr/VVM-ABC', '/checkout/success'].map((p) => `/${l}${p}`)))(
    'shows the whole shell on %s',
    async (pathname) => {
      await renderAt(pathname.split('/')[1], pathname);
      for (const id of ['page', 'footer', ...shell]) expect(screen.getByTestId(id)).toBeInTheDocument();
    },
  );

  it.each(locales)('still draws the page when the Search panel’s opening read fails, and hands the panel none of it (%s)', async (locale) => {
    const down = new Error('down');
    vi.spyOn(search, 'getOpeningContent').mockRejectedValueOnce(down);
    const log = vi.spyOn(console, 'error').mockImplementationOnce(() => {});
    onTestFinished(() => log.mockRestore());
    await renderAt(locale, `/${locale}/stores`);
    expect(screen.getByTestId('page')).toBeInTheDocument();
    expect(header.mock.lastCall![0].opening).toEqual({ keywords: [], lenses: [] });
    // A page built during the failure keeps the empty panel until the next build: the log is what says so.
    expect(log).toHaveBeenCalledExactlyOnceWith('Search opening read failed', down);
  });

  // The toast host is real here: it sits outside the shell's "not on Home" check (spec #343).
  it.each(locales)('shows a toast on Home in %s, with its close button named in that locale', async (locale) => {
    resetToasts();
    await renderAt(locale, `/${locale}/home`);
    act(() => showToast('error', 'Đăng nhập thất bại'));
    expect(screen.getByRole('alert')).toHaveTextContent('Đăng nhập thất bại');
    expect(screen.getByRole('button', { name: getDictionary(locale).common.close })).toBeInTheDocument();
  });

  // The pop-up is real here too, mounted once beside the toast host, outside the "not on Home" check (spec #343).
  it.each(locales)('opens the sign-in pop-up on Home in %s, and closing it there shows the red toast', async (locale) => {
    resetToasts();
    useAuthStore.setState({ isOpen: false });
    await renderAt(locale, `/${locale}/home`);
    const dict = getDictionary(locale);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    act(() => openAuth('sign-in'));
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByRole('dialog')).toHaveAccessibleName(dict.auth.signInTitle);
    act(() => screen.getByRole('button', { name: dict.common.close }).click());
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('alert')).toHaveTextContent(dict.auth.signInFailed);
  });

  // The opener is mounted with the pop-up: an old address's query on Home opens its step (spec #343).
  it.each(locales)('opens the step an old address sent to Home in %s, and clears the query', async (locale) => {
    useAuthStore.setState({ isOpen: false });
    window.history.replaceState(null, '', `${homePath(locale)}?auth=forgot-password`);
    await renderAt(locale, homePath(locale));
    expect(await screen.findByRole('dialog')).toHaveAccessibleName(getDictionary(locale).auth.forgot.title);
    expect(window.location.search).toBe('');
  });

  // `AnnounceTierUp` does this on /account: the host must be listening before the page's own effects run.
  it('shows a toast that a page raises as it mounts', async () => {
    function Toasts() {
      useEffect(() => showToast('error', 'Đăng nhập thất bại'), []);
      return null;
    }
    nav.pathname = '/vi/account';
    renderDocument(await LocaleLayout({ children: <Toasts />, params: Promise.resolve({ locale: 'vi' }) }));
    expect(screen.getByRole('alert')).toHaveTextContent('Đăng nhập thất bại');
  });

  it.each(locales)('keeps a toast set just before a move to another page in %s', async (locale) => {
    resetToasts();
    const { rerender } = await renderAt(locale, `/${locale}/account`);
    act(() => showToast('error', 'Đăng nhập thất bại'));
    nav.pathname = `/${locale}/home`;
    rerender(await LocaleLayout({ children: <p data-testid="page" />, params: Promise.resolve({ locale }) }));
    expect(screen.getByRole('alert')).toHaveTextContent('Đăng nhập thất bại');
  });
});
