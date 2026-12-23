import { describe, it, expect } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { Footer } from './footer';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { support } from '@/lib/api/resources/support';
import { COMPANY, STORES, contactEmail, contactHotline } from '@/lib/support/contact-channels';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '../../tests/route-tree';
import { policyAt } from '../../tests/policy-at';

const renderFooter = (locale: (typeof locales)[number]) => {
  const dict = getDictionary(locale);
  render(<Footer locale={locale} dict={dict} />);
  return { dict, footer: screen.getByRole('contentinfo') };
};

/** A page link, as opposed to the hotline's `tel:` and the email's `mailto:`. */
const isPage = (href: string) => href.startsWith('/');

/**
 * Every footer link used to point at the homepage, which reads as a working link and
 * goes nowhere useful. Each one now has to resolve to a real route.
 */
describe('Footer', () => {
  it.each(locales)('links only to real routes (%s)', (locale) => {
    const { footer } = renderFooter(locale);
    const hrefs = within(footer).getAllByRole('link').map((a) => a.getAttribute('href')!).filter(isPage);
    expect(hrefs.length).toBeGreaterThan(0);

    for (const href of hrefs) {
      expect(href, 'a footer link back to the homepage').not.toBe(`/${locale}`);
      expect(href).toMatch(new RegExp(`^/${locale}/`));
      expect(resolveRoute(SEGMENT_ROOT, pathSegments(href, { stripLocale: true })), href).not.toBeNull();
    }
  });

  it.each(locales)('sends each drawn link where the spec says (%s)', (locale) => {
    const { dict, footer } = renderFooter(locale);
    const link = (name: string) => within(footer).getByRole('link', { name: new RegExp(`^${name}$`) });

    expect(link(dict.footer.returnsPolicy)).toHaveAttribute('href', `/${locale}/support/policies/returns-warranty`);
    expect(link(dict.footer.shippingPolicy)).toHaveAttribute('href', `/${locale}/support/policies/shipping`);
    expect(link(dict.footer.promotionsPolicy)).toHaveAttribute('href', `/${locale}/support/policies/promotions`);
    expect(link(dict.footer.complaintsPolicy)).toHaveAttribute('href', `/${locale}/support/policies/complaints`);
    expect(link(dict.footer.allPolicies)).toHaveAttribute('href', `/${locale}/support`);
    expect(link(dict.footer.allStores)).toHaveAttribute('href', `/${locale}/stores`);
  });

  it.each(locales)('opens the Policy page each policy link names (%s)', async (locale) => {
    const { dict, footer } = renderFooter(locale);
    const names = {
      [dict.footer.returnsPolicy]: 'returns-warranty',
      [dict.footer.shippingPolicy]: 'shipping',
      [dict.footer.promotionsPolicy]: 'promotions',
      [dict.footer.complaintsPolicy]: 'complaints',
    };
    const links = Object.entries(names).map(([label, name]) => ({ name, href: within(footer).getByRole('link', { name: label }).getAttribute('href')! }));
    cleanup();

    for (const { name, href } of links) {
      render(await policyAt(href));
      expect(screen.getByRole('heading', { level: 1 }), href).toHaveTextContent((await support.getPolicyByName(name))!.title[locale]);
      cleanup();
    }
  });

  it('calls the hotline and writes to the email, both from the contact module', () => {
    const { footer } = renderFooter('vi');

    expect(within(footer).getByRole('link', { name: contactHotline().value })).toHaveAttribute('href', contactHotline().href);
    expect(within(footer).getByRole('link', { name: contactEmail().value })).toHaveAttribute('href', contactEmail().href);
  });

  it.each(locales)('shows the stores and company lines from the contact module (%s)', (locale) => {
    const { dict, footer } = renderFooter(locale);

    for (const store of STORES) expect(within(footer).getByText(store.address)).toBeInTheDocument();
    expect(within(footer).getByText(COMPANY.name)).toBeInTheDocument();
    expect(within(footer).getByText(fill(dict.footer.licence, { issuer: COMPANY.licenceIssuer }))).toBeInTheDocument();
  });

  it.each(locales)('shows the social marks and the badge as named pictures, not links (%s)', (locale) => {
    const { dict, footer } = renderFooter(locale);
    const pictures = [...Object.values(dict.footer.social), dict.footer.badge];

    for (const name of pictures) {
      const img = within(footer).getByRole('img', { name });
      expect(img.closest('a'), `${name} is inside a link`).toBeNull();
    }
  });

  it.each(locales)('has no order tracking link, tagline or copyright line (%s)', (locale) => {
    const { dict, footer } = renderFooter(locale);

    expect(within(footer).queryByRole('link', { name: dict.tracking.title })).toBeNull();
    expect(within(footer).queryByText(/©/)).toBeNull();
    expect(dict.footer).not.toHaveProperty('tagline');
    expect(dict.footer).not.toHaveProperty('rights');
  });

  /** Mobile draws no "Liên hệ" or "Mạng xã hội" heading; desktop does. Held by class, since jsdom applies no CSS. */
  it('hides the Liên hệ and Mạng xã hội headings below the desktop breakpoint', () => {
    const { dict, footer } = renderFooter('vi');

    for (const heading of [dict.footer.contact, dict.footer.socialTitle]) {
      expect(within(footer).getByText(heading)).toHaveClass('hidden', 'lg:block');
    }
  });
});
