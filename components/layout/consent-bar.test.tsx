import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { queued } from '@/tests/analytics-queue';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { CONSENT_KEY } from '@/lib/analytics/consent';
import { GoogleTag } from '@/lib/analytics/google-tag';
import { track } from '@/lib/analytics/analytics';
import { ConsentBar } from './consent-bar';
import { Footer } from './footer';

const nav = vi.hoisted(() => ({ pathname: '' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname, useSearchParams: () => new URLSearchParams() }));

const site = (locale: Locale = 'vi') => {
  const dict = getDictionary(locale);
  return <><ConsentBar locale={locale} dict={dict.consent} privacyLabel={dict.auth.legal.privacy} /><button>page</button><Footer locale={locale} dict={dict} /><GoogleTag /></>;
};
/** The site at an address: what the browser shows and what Next's router reports. */
const siteAt = (locale: Locale, path: string) => {
  nav.pathname = `/${locale}${path}`;
  window.history.pushState(null, '', nav.pathname);
  return site(locale);
};
const googleTags = () => [...document.querySelectorAll('script, link')].filter((tag) => /google/i.test(tag.outerHTML));
const pageViews = () => queued().filter(([, name]) => name === 'page_view');
const bar = () => screen.queryByRole('region');
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));
const { consent } = getDictionary('vi');

let visit = 0;
beforeEach(() => {
  nav.pathname = `/vi/visit-${visit++}`; // the module counts an address once
  window.history.pushState(null, '', nav.pathname);
  vi.stubEnv('NEXT_PUBLIC_GA_ID', 'G-TEST');
  localStorage.clear();
  document.title = 'Vivimoon';
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  delete window.dataLayer;
  googleTags().forEach((tag) => tag.remove());
});

describe('asking before measuring (#552)', () => {
  it.each(locales)('asks one question with two answers and the way to the privacy Policy in %s, without taking the focus', (locale) => {
    const dict = getDictionary(locale);
    render(site(locale));
    expect(screen.getByRole('region', { name: dict.consent.label })).toHaveTextContent(dict.consent.question);
    const [agree, decline] = [dict.consent.agree, dict.consent.decline].map((name) => screen.getByRole('button', { name }));
    expect(agree.className).toBe(decline.className);
    expect(screen.getByRole('link', { name: dict.auth.legal.privacy })).toHaveAttribute('href', `/${locale}/support/policies/privacy`);
    expect(screen.getByRole('button', { name: dict.consent.change })).toBeInTheDocument();
    expect(document.body).toHaveFocus();
  });

  it('loads and queues nothing of Google’s before an answer, nor after "Từ chối"', async () => {
    render(site());
    track({ name: 'view_item', params: { items: [] } });
    expect(googleTags()).toEqual([]);
    await press(consent.decline);
    track({ name: 'view_item', params: { items: [] } });
    expect(bar()).toBeNull();
    expect(googleTags()).toEqual([]);
    expect(window.dataLayer).toBeUndefined();
  });

  it('loads the tag on "Đồng ý", counts the page once and keeps the answer with its date and the notice’s version', async () => {
    const { unmount } = render(site());
    await press(consent.agree);
    expect(bar()).toBeNull();
    expect(googleTags()).not.toEqual([]);
    expect(pageViews()).toHaveLength(1);
    expect(queued()[0]).toEqual(['consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    }]);
    const kept = JSON.parse(localStorage.getItem(CONSENT_KEY)!);
    expect(kept).toEqual({ answer: 'granted', at: expect.any(String), notice: 1 });
    expect(Math.abs(Date.now() - Date.parse(kept.at))).toBeLessThan(60_000);
    unmount();
    render(site());
    expect(bar()).toBeNull();
  });

  it.each(locales)('does not ask on Home in %s and sends nothing from it, asks on the next page, and counts Home after the yes', async (locale) => {
    const { consent: words } = getDictionary(locale);
    const { rerender } = render(siteAt(locale, '/home'));
    track({ name: 'view_item', params: { items: [] } });
    expect(bar()).toBeNull();
    expect(googleTags()).toEqual([]);
    expect(window.dataLayer).toBeUndefined();
    rerender(siteAt(locale, '/stores'));
    expect(bar()).toBeInTheDocument();
    expect(document.body).toHaveFocus();
    await press(words.agree);
    expect(pageViews()).toHaveLength(1);
    rerender(siteAt(locale, '/home'));
    expect(bar()).toBeNull();
    expect(pageViews()).toHaveLength(2);
    expect(pageViews()[1][2]).toMatchObject({ page_location: expect.stringMatching(new RegExp(`/${locale}/home$`)) });
  });

  it('opens on Home when the shopper presses the footer’s link there', async () => {
    render(siteAt('vi', '/home'));
    await press(consent.change);
    expect(bar()).toHaveFocus();
    await press(consent.decline);
    expect(bar()).toBeNull();
  });

  it.each([
    ['another version of the notice', JSON.stringify({ answer: 'granted', at: '2026-12-24T00:00:00.000Z', notice: 0 })],
    ['an unknown answer', JSON.stringify({ answer: 'yes', at: '2026-12-24T00:00:00.000Z', notice: 1 })],
    ['junk', '{'],
  ])('asks again, and measures nothing, when what is kept is %s', (_, kept) => {
    localStorage.setItem(CONSENT_KEY, kept);
    render(site());
    expect(bar()).toBeInTheDocument();
    expect(googleTags()).toEqual([]);
  });

  it('opens again from the footer with the focus, and gives it back with the answer', async () => {
    render(site());
    await press(consent.decline);
    await press(consent.change);
    expect(bar()).toHaveFocus();
    await press(consent.change); // pressed again while it is open
    expect(bar()).toHaveFocus();
    await press(consent.agree);
    expect(bar()).toBeNull();
    expect(screen.getByRole('button', { name: consent.change })).toHaveFocus();
    expect(pageViews()).toHaveLength(1);
  });

  it('stops Google’s script and loads the page anew when "Đồng ý" is taken back', async () => {
    const { href, origin, pathname, search } = window.location;
    const reload = vi.fn();
    vi.stubGlobal('location', { href, origin, pathname, search, reload }); // jsdom's own cannot be watched
    render(site());
    await press(consent.agree);
    const before = queued().length;
    expect(reload).not.toHaveBeenCalled();
    await press(consent.change);
    await press(consent.decline);
    track({ name: 'view_item', params: { items: [] } });
    expect(queued()).toHaveLength(before);
    expect(window).toHaveProperty('ga-disable-G-TEST', true);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('asks nothing and links nothing without a measurement ID', () => {
    vi.stubEnv('NEXT_PUBLIC_GA_ID', '');
    render(site());
    expect(bar()).toBeNull();
    expect(screen.queryByRole('button', { name: consent.change })).toBeNull();
  });
});
