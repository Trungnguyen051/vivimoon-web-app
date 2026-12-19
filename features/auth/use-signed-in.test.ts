import { describe, it, expect } from 'vitest';
import { sitePath } from './use-signed-in';

/** `next` and `leaveTo` are taken only as addresses on this site (spec #343). */
describe('sitePath', () => {
  it.each(['/\\evil.example/vi', '//evil.example/vi', 'https://evil.example/vi', 'javascript:alert(1)'])('refuses an address that leaves the site: %s', (next) => {
    expect(sitePath(next)).toBeUndefined();
  });

  it('keeps a path on this site with its query and hash', () => {
    expect(sitePath('/vi/account?x=1#y')).toBe('/vi/account?x=1#y');
    expect(sitePath(`${window.location.origin}/vi/orders`)).toBe('/vi/orders');
  });
});
