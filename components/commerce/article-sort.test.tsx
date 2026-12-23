import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { atWidth } from '@/tests/at-width';
import { ArticleSort } from './article-sort';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn() }),
}));
afterEach(() => vi.restoreAllMocks());

it('closes its open list when the screen turns to desktop, which hides the select', async () => {
  const turn = atWidth(false);
  render(<ArticleSort sort="newest" hrefs={{ newest: '/vi/articles', oldest: '/vi/articles?sort=oldest' }} dict={getDictionary('vi')} />);
  await userEvent.click(screen.getByRole('combobox'));
  expect(await screen.findAllByRole('option')).toHaveLength(2);
  act(turn);
  await waitFor(() => expect(screen.queryByRole('option')).toBeNull());
  // Back on the phone it stays closed.
  act(turn);
  expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
});
