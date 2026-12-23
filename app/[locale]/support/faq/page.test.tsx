import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { getURLFromRedirectError } from 'next/dist/client/components/redirect';
import { isRedirectError } from 'next/dist/client/components/redirect-error';
import { proxy } from '@/proxy';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import RetiredFaqPage from './page';

/** Where a browser lands from an old address: through the proxy, which keeps the query, then this route, which drops it. A Location's own `#` replaces the browser's. */
async function follow(address: string): Promise<string> {
  let url = new URL(address, 'http://localhost');
  const hop = proxy(new NextRequest(url)).headers.get('location');
  if (hop) url = new URL(hop);
  const segments = pathSegments(url.pathname, { stripLocale: false });
  expect(resolveRoute(SEGMENT_ROOT, segments.slice(1)), url.pathname).toEqual({ viaDynamic: false });
  expect(segments.slice(1)).toEqual(['support', 'faq']);
  // Handed over as Next does, whatever the page reads.
  const props = { params: Promise.resolve({ locale: segments[0] }), searchParams: Promise.resolve(Object.fromEntries(url.searchParams)) };
  const error = await RetiredFaqPage(props).catch((e: unknown) => e);
  if (!isRedirectError(error)) throw error;
  return getURLFromRedirectError(error);
}

describe('the retired FAQ page', () => {
  it.each([
    ['/vi/support/faq', '/vi/support#'],
    ['/vi/support/faq?q=x', '/vi/support#'],
    ['/en/support/faq?category=giao-hang&q=x', '/en/support#'],
    ['/support/faq?q=x', '/vi/support#'],
  ])('%s forwards to the Support hub', async (from, to) => {
    expect(await follow(from)).toBe(to);
  });

  it('is not found under an unknown locale', async () => {
    await expect(RetiredFaqPage({ params: Promise.resolve({ locale: 'fr' }) })).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  });
});
