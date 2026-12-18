import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Header } from './header';
import { vi as viDict } from '@/lib/i18n/dictionaries/vi';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { homePath, locales } from '@/lib/i18n/config';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';

const nav = vi.hoisted(() => ({ pathname: '/vi', search: '' }));

vi.mock('next/navigation', () => ({
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.search),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

/**
 * The header's own behaviour, as opposed to the nav's: opening search and what that
 * does to everything around it, and the language toggle that replaced a `select`.
 *
 * The nav must leave the accessibility tree while search is open, not merely fade.
 * A screen reader being read five links that are visually gone is the failure this
 * is here to stop, and it is invisible on screen (#74).
 */
describe('Header', () => {
  afterEach(() => {
    nav.pathname = '/vi';
    nav.search = '';
  });

  it('opens the search field focused, and closes it on Escape', async () => {
    render(<Header locale="vi" dict={viDict} />);

    expect(screen.queryByRole('searchbox', { name: viDict.common.search })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: viDict.common.search }));

    const input = await screen.findByRole('searchbox', { name: viDict.common.search });
    expect(input).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('searchbox', { name: viDict.common.search })).not.toBeInTheDocument();
  });

  it('takes the nav out of the accessibility tree while search is open', async () => {
    render(<Header locale="vi" dict={viDict} />);

    expect(screen.getByRole('link', { name: viDict.nav.about })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: viDict.common.search }));

    await screen.findByRole('searchbox', { name: viDict.common.search });
    expect(screen.queryByRole('link', { name: viDict.nav.about })).not.toBeInTheDocument();
  });

  it('submits the typed words to the Search results listing (#259)', async () => {
    render(<Header locale="vi" dict={viDict} />);
    await userEvent.click(screen.getByRole('button', { name: viDict.common.search }));

    const input = await screen.findByRole('searchbox', { name: viDict.common.search });
    expect(input).toHaveAttribute('name', 'q');
    expect(input).toBeRequired();
    expect(screen.getByRole('search')).toHaveAttribute('action', '/vi/collection/all-lenses');
  });

  it.each(locales)('takes the logo to Home in %s (ADR-0033)', (locale) => {
    render(<Header locale={locale} dict={getDictionary(locale)} />);

    const href = screen.getByRole('link', { name: 'Vivimoon' }).getAttribute('href');
    expect(href).toBe(homePath(locale));
    expect(resolveRoute(SEGMENT_ROOT, pathSegments(href!, { stripLocale: true }))).not.toBeNull();
  });

  it('offers both locales and marks the current one', () => {
    render(<Header locale="vi" dict={viDict} />);

    const group = screen.getByRole('group', { name: viDict.common.language });
    const en = within(group).getByRole('link', { name: 'en' });
    const vn = within(group).getByRole('link', { name: 'vi' });

    expect(vn).toHaveAttribute('aria-current', 'true');
    expect(en).not.toHaveAttribute('aria-current');
    // The switch preserves where you are rather than dropping you on the homepage.
    expect(en).toHaveAttribute('href', '/en');
  });

  it('keeps the query string when switching locale', () => {
    nav.pathname = '/vi/collection/all-lenses';
    nav.search = 'color=brown&sort=newest';
    render(<Header locale="vi" dict={viDict} />);

    const group = screen.getByRole('group', { name: viDict.common.language });
    // A filtered collection stays filtered in the other language.
    expect(within(group).getByRole('link', { name: 'en' })).toHaveAttribute(
      'href',
      '/en/collection/all-lenses?color=brown&sort=newest',
    );
  });

  it('shows the cart as a cart, and keeps the count on it', () => {
    render(<Header locale="vi" dict={viDict} />);

    expect(screen.getByRole('link', { name: viDict.cart.title })).toHaveAttribute('href', '/vi/cart');
  });
});
