/**
 * Storybook's stand-in for `node:crypto`: the order mock (reached through the auth and account mocks the
 * address-book handlers call) draws its order codes with `randomBytes`, and a browser has no `node:crypto`.
 * Only what the mocks use is here: add to it when a mock needs more.
 */
export const randomBytes = (size: number) => crypto.getRandomValues(new Uint8Array(size));
