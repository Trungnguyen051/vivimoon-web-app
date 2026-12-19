/**
 * Contract conformance — upstream side.
 *
 * Skipped unless UPSTREAM_API_BASE_URL is set, so CI stays green without a
 * live backend. Run this against Vivimoon's API before flipping a resource to
 * upstream: green here means that resource is safe to cut over, and red names
 * the exact endpoint and field that disagrees with the contract.
 *
 *   UPSTREAM_API_BASE_URL=https://api.vivimoon.vn npm run test:contract:upstream
 */
import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { upstreamFetch } from '@/lib/api/upstream/fetch';
import { productSchema, collectionSchema, listingSchema, reviewSchema } from '@/lib/api/schemas/catalog';

const configured = Boolean(process.env.UPSTREAM_API_BASE_URL);
const describeUpstream = configured ? describe : describe.skip;

describeUpstream('catalog contract against the live API', () => {
  it('GET /products returns the Listing read matching the contract', async () => {
    const listing = await upstreamFetch('/products', listingSchema);
    expect(listing.products.length).toBeGreaterThan(0);
  });

  it('GET /products takes a filter group option from its own answer', async () => {
    const { groups } = await upstreamFetch('/products', listingSchema);
    const color = groups.find((g) => g.id === 'color')!.options[0];
    const listing = await upstreamFetch(`/products?color=${color.id}`, listingSchema);
    expect(listing.total).toBeGreaterThan(0);
  });

  it('GET /products/:slug returns one product matching the contract', async () => {
    const { products: [first] } = await upstreamFetch('/products', listingSchema);
    const one = await upstreamFetch(`/products/${first.slug}`, productSchema);
    expect(one.slug).toBe(first.slug);
  });

  it('GET /products/:slug/reviews matches the contract', async () => {
    const { products: [first] } = await upstreamFetch('/products', listingSchema);
    await upstreamFetch(`/products/${first.slug}/reviews`, z.array(reviewSchema));
  });

  it('GET /collections matches the contract', async () => {
    const list = await upstreamFetch('/collections', z.array(collectionSchema));
    expect(list.length).toBeGreaterThan(0);
  });

  it('GET /collections/:slug returns the Listing read of that Collection', async () => {
    const [collection] = await upstreamFetch('/collections', z.array(collectionSchema));
    const listing = await upstreamFetch(`/collections/${collection.slug}`, listingSchema);
    expect(listing.collection.slug).toBe(collection.slug);
  });
});
