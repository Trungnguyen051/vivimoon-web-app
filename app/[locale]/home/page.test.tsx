import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import HomePage from './page';

async function renderHome(locale: Locale) {
  return render(await HomePage({ params: Promise.resolve({ locale }) }));
}

/** Home, the splash (ADR-0033, #337): two picture panels, each with one "Khám phá ngay" button. */
describe('Home', () => {
  it.each(locales)('shows both panels with their label, line and button in %s', async (locale) => {
    const { homeSplash: home } = getDictionary(locale);
    await renderHome(locale);
    for (const panel of [home.brandStory, home.products]) {
      expect(screen.getByText(panel.title)).toBeInTheDocument();
      expect(screen.getByText(panel.body)).toBeInTheDocument();
    }
    expect(screen.getAllByText(home.explore)).toHaveLength(2);
  });

  it.each(locales)('in %s, the only links are the two buttons, to About and to Products Home', async (locale) => {
    const { homeSplash: home } = getDictionary(locale);
    const { container } = await renderHome(locale);
    const links = screen.getAllByRole('link');
    expect(container.querySelectorAll('a')).toHaveLength(2);
    expect(links.map((link) => link.textContent)).toEqual([home.explore, home.explore]);

    // Each is followed into the real route tree to the page it names, not through a catch-all.
    const destinations = { [home.brandStory.title]: `/${locale}/about`, [home.products.title]: `/${locale}/products` };
    for (const [title, href] of Object.entries(destinations)) {
      const link = screen.getByRole('link', { description: title });
      expect(link.getAttribute('href')).toBe(href);
      expect(resolveRoute(SEGMENT_ROOT, pathSegments(href, { stripLocale: true })), href).toEqual({ viaDynamic: false });
    }
  });

  it.each(locales)('in %s, has one heading and marks each picture as decoration', async (locale) => {
    const { container } = await renderHome(locale);
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    const pictures = container.querySelectorAll('img');
    expect(pictures).toHaveLength(2);
    for (const picture of pictures) expect(picture.getAttribute('alt')).toBe('');
  });

  it('zooms each picture inside its panel, which clips it', async () => {
    const { container } = await renderHome('vi');
    const zooms = container.querySelectorAll('[data-hover-zoom]');
    expect(zooms).toHaveLength(2);
    for (const zoom of zooms) {
      expect(zoom.className).toMatch(/\bgroup-hover:scale-\d+\b/);
      expect(zoom.querySelector('img')).not.toBeNull();
      // The clip is an ancestor inside the panel, so the zoom never changes the panel's size.
      expect(zoom.closest('.overflow-hidden')).not.toBeNull();
    }
  });
});
