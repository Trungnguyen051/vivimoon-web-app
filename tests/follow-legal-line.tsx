import { expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { support } from '@/lib/api/resources/support';
import { policyAt } from './policy-at';

/** Follows the terms and privacy links of the open pop-up step's legal line to the Policy pages they open. */
export async function followLegalLine(locale: Locale) {
  const { legal } = getDictionary(locale).auth;
  for (const [label, policy] of [[legal.terms, 'terms'], [legal.privacy, 'privacy']]) {
    const href = screen.getByRole('link', { name: label }).getAttribute('href')!;
    const { container, unmount } = render(await policyAt(href));
    expect(container.querySelector('h1'), href).toHaveTextContent((await support.getPolicyByName(policy))!.title[locale]);
    unmount();
  }
}
