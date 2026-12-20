import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import ProductPage from './page';
import { products, reviews } from '@/content/mock';

vi.mock('@/lib/auth/cookie', () => ({ readSessionUserId: async () => null }));
vi.mock('next/navigation', async (orig) => ({
  ...(await orig<typeof import('next/navigation')>()),
  usePathname: () => '/en',
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

async function renderProduct(slug: string) {
  return render(await ProductPage({ params: Promise.resolve({ locale: 'en', slug }) }));
}

/** The frames draw no review list, helpful votes, write button or Bundle block (ADR 0037, #386). */
describe('a product page', () => {
  it('shows no review, no write or helpful button and no Bundle block', async () => {
    const product = products.find((p) => p.bundle && reviews.some((r) => r.productId === p.id && r.status === 'approved'))!;
    await renderProduct(product.slug);

    for (const r of reviews.filter((r) => r.productId === product.id)) expect(screen.queryByText(r.body)).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /review/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /write a review|helpful/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Buy together and save' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /bundle/i })).not.toBeInTheDocument();
  });
});
