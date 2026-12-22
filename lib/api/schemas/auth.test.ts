import { describe, it, expect } from 'vitest';
import { identifierSchema, registerSchema, otpVerifySchema, passwordResetSchema, passwordSchema, otpRequestSchema, otpChannelSchema, userSchema, normalizePhone } from './auth';
import { accountPatchSchema } from './account';

describe('identifierSchema', () => {
  it('accepts a Vietnamese mobile number', () => {
    expect(identifierSchema.parse('0912345678')).toBe('0912345678');
  });

  it('accepts +84 form', () => {
    expect(identifierSchema.parse('+84912345678')).toBe('+84912345678');
  });

  it('accepts an email', () => {
    expect(identifierSchema.parse('a@b.vn')).toBe('a@b.vn');
  });

  it('rejects a string that is neither', () => {
    expect(() => identifierSchema.parse('not-a-contact')).toThrow();
  });
});

describe('normalizePhone', () => {
  it('collapses the +84 form to its 0-prefixed equivalent', () => {
    expect(normalizePhone('+84912345678')).toBe('0912345678');
  });

  it('leaves an already 0-prefixed number unchanged', () => {
    expect(normalizePhone('0912345678')).toBe('0912345678');
  });

  it('is a no-op for an email', () => {
    expect(normalizePhone('a@b.vn')).toBe('a@b.vn');
  });

  it('makes the two accepted formats of the same number equal', () => {
    expect(normalizePhone('+84912345678')).toBe(normalizePhone('0912345678'));
  });
});

describe('registerSchema', () => {
  const ok = { phone: '0912345678', name: 'Mai', password: 'abcdefg1' };

  it('accepts name, phone and a password', () => {
    expect(registerSchema.parse(ok).phone).toBe('0912345678');
  });

  it('requires the password, under the password rule', () => {
    expect(() => registerSchema.parse({ ...ok, password: undefined })).toThrow();
    expect(() => registerSchema.parse({ ...ok, password: 'abcdefgh' })).toThrow();
  });

  it('may name the channel the code goes by', () => {
    expect(registerSchema.parse({ ...ok, channel: 'sms' }).channel).toBe('sms');
  });

  it('rejects an empty name and an email in place of the phone', () => {
    expect(() => registerSchema.parse({ ...ok, name: '' })).toThrow();
    expect(() => registerSchema.parse({ ...ok, phone: 'a@b.vn' })).toThrow();
  });
});

describe('otpVerifySchema', () => {
  it('accepts a six-digit code', () => {
    expect(otpVerifySchema.parse({ otpId: 'o1', code: '123456' }).code).toBe('123456');
  });

  it('rejects a five-digit code', () => {
    expect(() => otpVerifySchema.parse({ otpId: 'o1', code: '12345' })).toThrow();
  });

  it('rejects a non-numeric code', () => {
    expect(() => otpVerifySchema.parse({ otpId: 'o1', code: 'abcdef' })).toThrow();
  });
});

describe('passwordResetSchema', () => {
  it('requires a reset token and a new password', () => {
    const r = passwordResetSchema.parse({ resetToken: 't', newPassword: 'abcdefg1' });
    expect(r.resetToken).toBe('t');
  });

  it('holds the new password to the password rule', () => {
    expect(() => passwordResetSchema.parse({ resetToken: 't', newPassword: '12345678' })).toThrow();
  });
});

// The one statement of the rule (ADR-0035): at least 8 characters, at least one letter and one digit.
describe('passwordSchema', () => {
  it.each(['abcdefg1', '1234567a', 'vivimoon123', 'Mậtkhẩu9'])('accepts %s', (password) => {
    expect(passwordSchema.safeParse(password).success).toBe(true);
  });

  it.each([
    ['too short', 'abcdef1'],
    ['no digit', 'abcdefgh'],
    ['no letter', '12345678'],
    ['empty', ''],
  ])('refuses a password with %s', (_reason, password) => {
    expect(passwordSchema.safeParse(password).success).toBe(false);
  });
});

describe('otpRequestSchema', () => {
  it.each(otpChannelSchema.options)('accepts the %s channel', (channel) => {
    expect(otpRequestSchema.parse({ identifier: '0912345678', purpose: 'reset', channel }).channel).toBe(channel);
  });

  it('leaves the channel to the default when none is asked for', () => {
    expect(otpRequestSchema.parse({ identifier: '0912345678', purpose: 'reset' }).channel).toBeUndefined();
  });

  it('refuses a channel that is not offered', () => {
    expect(() => otpRequestSchema.parse({ identifier: '0912345678', purpose: 'reset', channel: 'email' })).toThrow();
  });

  it('sends a lookup code to a phone only', () => {
    expect(otpRequestSchema.safeParse({ identifier: '0912345678', purpose: 'lookup' }).success).toBe(true);
    expect(otpRequestSchema.safeParse({ identifier: 'mai@example.vn', purpose: 'reset' }).success).toBe(true);
    const refused = otpRequestSchema.safeParse({ identifier: 'mai@example.vn', purpose: 'lookup' });
    expect(refused.error?.issues.map((issue) => issue.path)).toEqual([['identifier']]);
  });
});

describe('userSchema', () => {
  const user = { id: 'u', phone: '0912345678', name: 'Phạm Minh Anh', createdAt: '2026-01-01T00:00:00.000Z' };

  it('may carry a short name', () => {
    expect(userSchema.parse({ ...user, shortName: 'Minh Anh' }).shortName).toBe('Minh Anh');
    expect(userSchema.parse(user).shortName).toBeUndefined();
  });

  it('refuses an empty short name', () => {
    expect(() => userSchema.parse({ ...user, shortName: '' })).toThrow();
  });

  // Welcome belongs to sign-up now (ADR-0035): nothing on the account says whether it was seen.
  it('carries no onboardedAt, and an account update cannot set one', () => {
    expect(userSchema.parse({ ...user, onboardedAt: '2026-01-01T00:00:00.000Z' })).not.toHaveProperty('onboardedAt');
    expect(accountPatchSchema.safeParse({ onboardedAt: '2026-01-01T00:00:00.000Z' }).success).toBe(false);
  });
});
