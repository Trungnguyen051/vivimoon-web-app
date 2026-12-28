import { users as seedUsers, type MockUser } from '@/content/mock';
// The mock itself, not the resource index: orders' mock reaches back here through account's, and an index evaluated mid-cycle reads its mock before it exists.
import { mockOrders } from '@/lib/api/resources/orders/mock';
import type { ApiErrorDetails, ErrorCode } from '@/lib/api/schemas/common';
import { passwordSchema, phoneKey, type LoginInput, type OtpChallenge, type OtpPurpose, type OtpRequestInput, type OtpVerifyInput, type OtpVerifyResult, type PasswordResetInput, type RegisterInput, type User } from '@/lib/api/schemas/auth';

/** Thrown by the mock so route handlers can map to an error code, with what the pop-up shows beside it. */
export class AuthError extends Error {
  constructor(message: string, readonly code: ErrorCode, readonly details: ApiErrorDetails = {}) {
    super(message);
    this.name = 'AuthError';
  }
}

interface OtpRecord { identifier: string; code: string; purpose: OtpPurpose; expiresAt: number; attempts: number }
interface ResetRecord { userId: string; expiresAt: number }
interface LookupRecord { phone: string; expiresAt: number }
/** What one phone has used up (wrong passwords, or codes sent), and when its lock ends. */
interface Tally { count: number; lockedUntil?: number }

// In-memory state. Resets on every server restart, which is correct for a mock.
let store: MockUser[] = seedUsers.map((u) => ({ ...u }));
const otps = new Map<string, OtpRecord>();
const resets = new Map<string, ResetRecord>();
/** Phones unlocked for the Loyalty Lookup, by token. */
const lookups = new Map<string, LookupRecord>();
/** Registrations awaiting their OTP, by challenge id (so a second register for the same phone cannot swap the first one's password). Not accounts until verified (ADR-0021). */
const pendingSignups = new Map<string, RegisterInput>();
/** By phone (`identityKey`): wrong passwords, and codes sent. */
const loginTally = new Map<string, Tally>();
const sendTally = new Map<string, Tally>();

/** Test helper — restores the fixture state between cases. */
export function resetMockAuthState(): void {
  store = seedUsers.map((u) => ({ ...u }));
  otps.clear();
  resets.clear();
  lookups.clear();
  pendingSignups.clear();
  loginTally.clear();
  sendTally.clear();
}

const OTP_TTL_MS = 5 * 60 * 1000;
const RESET_TTL_MS = 15 * 60 * 1000;
/** How long a verified lookup stays open (the backend's to decide). */
export const LOOKUP_TTL_MS = 30 * 60 * 1000;
/**
 * The design's numbers (backend's to decide): 5 wrong passwords, or 5 codes sent, lock a phone for 15 minutes;
 * 5 wrong codes burn a challenge, since six digits fall to an unlimited guesser.
 */
export const MAX_TRIES = 5;
export const LOCK_MS = 15 * 60 * 1000;

const identityKey = (identifier: string) => (identifier.includes('@') ? identifier.trim().toLowerCase() : phoneKey(identifier));

/** Refuses while the phone is locked; a lock that has run out starts the count afresh. */
function checkLock(tallies: Map<string, Tally>, key: string): void {
  const lockedUntil = tallies.get(key)?.lockedUntil;
  if (lockedUntil === undefined) return;
  if (lockedUntil > Date.now()) {
    throw new AuthError('Too many tries. Try again later', 'rate_limited', { lockedUntil: new Date(lockedUntil).toISOString() });
  }
  tallies.delete(key);
}

/** Counts one against the phone; the count that reaches the limit locks it. Returns the tries left. */
function tally(tallies: Map<string, Tally>, key: string): number {
  const s = tallies.get(key) ?? { count: 0 };
  tallies.set(key, s);
  if (++s.count >= MAX_TRIES) s.lockedUntil = Date.now() + LOCK_MS;
  return MAX_TRIES - s.count;
}

/** The mock stands in for the backend, which checks the rule too (ADR-0028), whoever calls it. */
function checkPassword(password: string, field: 'password' | 'newPassword'): void {
  const rule = passwordSchema.safeParse(password);
  if (!rule.success) throw new AuthError(rule.error.issues[0].message, 'validation_failed', { field });
}

function publicUser(u: MockUser): User {
  const { password, ...rest } = u;
  return { ...rest, hasPassword: password !== undefined };
}

function findByIdentifier(identifier: string): MockUser | undefined {
  const v = identityKey(identifier);
  return store.find((u) => phoneKey(u.phone) === v || u.email?.toLowerCase() === v);
}

/**
 * What the backend does when a phone is verified (ADR-0028). An account's phone is one it verified at sign-up
 * (ADR-0021) and can't change. Guest orders with that phone join the account at that
 * moment, once and for good (ADR-0026). A failure must not report a sign-in that succeeded as failed; what's left waits for the next one.
 */
async function signedIn(user: User): Promise<OtpVerifyResult> {
  const { phone, id } = user;
  if (phone) await mockOrders.joinGuestOrders(phone, id).catch(() => {});
  return { kind: 'session', user };
}

function randomId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function randomCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

// The two below are the mock backend's own, so they stay off `mockAuth`, the shape a real adapter has to match.

/** Whether a lookup token is live and was made for this phone. It is not spent: it opens the phone until it runs out. */
export function lookupTokenOpens(token: string, phone: string): boolean {
  const record = lookups.get(token);
  return !!record && record.expiresAt > Date.now() && record.phone === phoneKey(phone);
}

/** The account with this phone, for what the Loyalty Lookup calls its holder. */
export function accountByPhone(phone: string): User | undefined {
  const user = store.find((u) => phoneKey(u.phone) === phoneKey(phone));
  return user && publicUser(user);
}

export const mockAuth = {
  /** Holds the registration and issues a `signup` challenge; the account exists only once it is verified. */
  async register(input: RegisterInput): Promise<OtpChallenge> {
    if (findByIdentifier(input.phone)) {
      throw new AuthError('This phone already has an account', 'phone_registered', { field: 'phone' });
    }
    checkPassword(input.password, 'password');
    const challenge = await this.requestOtp({ identifier: input.phone, purpose: 'signup', channel: input.channel });
    pendingSignups.set(challenge.otpId, input);
    return challenge;
  },

  async login({ identifier, password }: LoginInput): Promise<User> {
    const key = identityKey(identifier);
    checkLock(loginTally, key);
    const user = findByIdentifier(identifier);
    // Identical failure, and count, for unknown account and wrong password: a
    // difference would turn the sign-in form into an account-enumeration oracle.
    if (!user || user.password !== password) {
      const triesLeft = tally(loginTally, key);
      checkLock(loginTally, key); // the failure that used the last try answers with the lock
      throw new AuthError('Invalid phone/email or password', 'wrong_credentials', { triesLeft });
    }
    loginTally.delete(key);
    return publicUser(user);
  },

  async requestOtp({ identifier, purpose, channel = 'zalo' }: OtpRequestInput): Promise<OtpChallenge> {
    // The mock reveals a reset for a phone with no account, so the drawn state can be reached (ADR-0035); the backend decides.
    if (purpose === 'reset' && !findByIdentifier(identifier)) {
      throw new AuthError('No account with this phone', 'no_account', { field: 'identifier' });
    }
    const key = identityKey(identifier);
    checkLock(sendTally, key);
    tally(sendTally, key);
    const otpId = randomId('otp');
    const code = randomCode();
    const expiresAt = Date.now() + OTP_TTL_MS;
    otps.set(otpId, { identifier, code, purpose, expiresAt, attempts: 0 });
    return {
      otpId,
      expiresAt: new Date(expiresAt).toISOString(),
      channel,
      devCode: code,
    };
  },

  async verifyOtp({ otpId, code }: OtpVerifyInput): Promise<OtpVerifyResult> {
    const record = otps.get(otpId);
    if (!record || record.expiresAt < Date.now()) {
      throw new AuthError('That code is invalid or has expired', 'unauthorized');
    }
    if (record.code !== code) {
      if (++record.attempts >= MAX_TRIES) otps.delete(otpId); // burnt — the right code no longer works either
      throw new AuthError('That code is wrong', 'wrong_code', { triesLeft: MAX_TRIES - record.attempts });
    }
    otps.delete(otpId); // single use — no replay
    sendTally.delete(identityKey(record.identifier)); // the phone is proven; its sends count afresh

    if (record.purpose === 'signup') {
      // A signup code only ever creates the account submitted with it — never signs in to an existing one.
      const pending = pendingSignups.get(otpId);
      pendingSignups.delete(otpId);
      if (!pending || findByIdentifier(pending.phone)) {
        throw new AuthError('That code is invalid or has expired', 'unauthorized');
      }
      const created: MockUser = {
        id: randomId('u'), phone: phoneKey(pending.phone), name: pending.name,
        createdAt: new Date().toISOString(), password: pending.password,
      };
      store.push(created);
      return signedIn(publicUser(created));
    }

    // Before any account is looked for: a lookup proves the phone and nothing else, known or not.
    if (record.purpose === 'lookup') {
      const lookupToken = randomId('lkp');
      lookups.set(lookupToken, { phone: phoneKey(record.identifier), expiresAt: Date.now() + LOOKUP_TTL_MS });
      return { kind: 'lookup', lookupToken };
    }

    const user = findByIdentifier(record.identifier);
    if (!user) throw new AuthError('That code is invalid or has expired', 'unauthorized');

    if (record.purpose === 'reset') {
      const resetToken = randomId('rst');
      resets.set(resetToken, { userId: user.id, expiresAt: Date.now() + RESET_TTL_MS });
      return { kind: 'reset', resetToken };
    }
    return signedIn(publicUser(user));
  },

  async resetPassword({ resetToken, newPassword }: PasswordResetInput): Promise<User> {
    const record = resets.get(resetToken);
    if (!record || record.expiresAt < Date.now()) {
      throw new AuthError('That reset link is invalid or has expired', 'unauthorized');
    }
    const user = store.find((u) => u.id === record.userId);
    if (!user) throw new AuthError('Account not found', 'not_found');
    checkPassword(newPassword, 'newPassword');
    // Refused before the token is spent, so the shopper can pick another.
    if (user.password === newPassword) {
      throw new AuthError('The new password is the same as the old one', 'same_password', { field: 'newPassword' });
    }
    resets.delete(resetToken);
    user.password = newPassword;
    return publicUser(user);
  },

  /** Needs the current password when the account has one. */
  async deleteUser(id: string, currentPassword?: string): Promise<void> {
    const i = store.findIndex((u) => u.id === id);
    if (i === -1) throw new AuthError('Account not found', 'not_found');
    if (store[i].password !== undefined && currentPassword !== store[i].password) {
      throw new AuthError('Your current password is incorrect', 'unauthorized');
    }
    store.splice(i, 1);
  },

  async getUserById(id: string): Promise<User | null> {
    const user = store.find((u) => u.id === id);
    return user ? publicUser(user) : null;
  },

  /**
   * Used by the account resource, which shares this store. A `password`
   * change must carry the `currentPassword` it replaces, unless there is none
   * yet (an account setting its first one).
   */
  async updateUser(
    id: string,
    { currentPassword, ...patch }: Partial<Pick<MockUser, 'name' | 'email' | 'dob' | 'password' | 'preferredPaymentMethod' | 'gender' | 'defaultRx'>> & { currentPassword?: string },
  ): Promise<User> {
    const user = store.find((u) => u.id === id);
    if (!user) throw new AuthError('Account not found', 'not_found');
    if (patch.email !== undefined) {
      const email = patch.email.toLowerCase();
      if (store.some((u) => u.id !== id && u.email?.toLowerCase() === email)) {
        throw new AuthError('That email is already registered', 'conflict', { field: 'email' });
      }
    }
    // The birthday is saved once: the backend's rule, which the mock plays (a repeat of the saved day is no change).
    if (patch.dob !== undefined && user.dobLocked && patch.dob !== user.dob) {
      throw new AuthError('Your birthday can only be changed once. Contact support to change it.', 'conflict', { field: 'dob' });
    }
    if (patch.password !== undefined && user.password !== undefined) {
      // A wrong current password is `wrong_credentials`, not `unauthorized`: the browser client reads that as an ended session. It counts on the sign-in tally (the design writes 5 tries, 15 minutes).
      const key = identityKey(user.phone || user.email || user.id);
      checkLock(loginTally, key);
      if (currentPassword !== user.password) {
        const triesLeft = tally(loginTally, key);
        checkLock(loginTally, key); // the failure that used the last try answers with the lock
        throw new AuthError('Your current password is incorrect', 'wrong_credentials', { triesLeft });
      }
      if (patch.password === user.password) {
        throw new AuthError('The new password is the same as the old one', 'same_password', { field: 'password' });
      }
      loginTally.delete(key);
    }
    Object.assign(user, patch, patch.dob !== undefined && { dobLocked: true });
    return publicUser(user);
  },
};

export type Auth = typeof mockAuth;
