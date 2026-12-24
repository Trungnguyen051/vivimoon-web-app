import { expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import ProductLayout from '@/app/[locale]/product/[slug]/layout';
import Loading from '@/app/[locale]/product/[slug]/loading';
import { products } from '@/content/mock';
import { locales } from '@/lib/i18n/config';

const { track } = vi.hoisted(() => ({ track: vi.fn() }));
vi.mock('@/lib/analytics/analytics', () => ({ track }));

const layout = (locale: string, slug: string) => ProductLayout({ children: <Loading />, params: Promise.resolve({ locale, slug }) });

it.each(products.map(({ slug }) => slug))('draws the outline of %s with its own first picture, and sends no event: only the page that follows is counted as seen (spec #585)', async (slug) => {
  const lens = products.find((product) => product.slug === slug)!;
  const { container } = render(await layout('vi', slug));
  expect(container.querySelector('[data-handle="gallery-picture"] img')).toHaveAttribute('src', expect.stringContaining(encodeURIComponent(lens.images[0])));
  // A grey chip per power for each eye, beside the other grey parts.
  expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(2 * lens.powers.length);
  expect(track).not.toHaveBeenCalled();
});

it.each(locales)('answers 404 for an unknown lens above the loading screen, in %s', async (locale) => {
  await expect(layout(locale, 'no-such-lens')).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
});
