import { describe, it, expect, vi, afterEach } from 'vitest';
import { siteUrl } from './site-url';

afterEach(() => vi.unstubAllEnvs());

describe('SITE_URL', () => {
  it.each(['', '  '])('is no address while empty (%j)', (value) => {
    vi.stubEnv('SITE_URL', value);
    expect(siteUrl()).toBeUndefined();
  });

  it.each(['https://example.com', 'https://example.com/', ' https://example.com/shop?a=1#b '])('is the site\'s origin (%s)', (value) => {
    vi.stubEnv('SITE_URL', value);
    expect(siteUrl()).toBe('https://example.com');
  });

  it.each(['example.com', '/shop', 'ftp://example.com', 'https:example.com', 'https://'])('refuses %s by name', (value) => {
    vi.stubEnv('SITE_URL', value);
    expect(() => siteUrl()).toThrow('SITE_URL');
  });

  it('stops a build and a start with a value it refuses', async () => {
    vi.stubEnv('SITE_URL', 'example.com');
    vi.resetModules();
    await expect(import('@/next.config')).rejects.toThrow('SITE_URL');
  });
});
