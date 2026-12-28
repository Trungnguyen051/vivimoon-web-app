import { defaultRxSchema } from './rx';
import { z } from 'zod';
import { paymentMethodTypeSchema } from './payments';

/** A Vietnamese mobile in its local form, as the sign-in pop-up takes it: ten digits, `0…`. */
export const PHONE_DIGITS = 10;
/** Vietnamese mobile: local 0-prefixed, or the same nine digits in +84 international form. */
const VN_PHONE = new RegExp(`^(0|\\+84)\\d{${PHONE_DIGITS - 1}}$`);


export const identifierSchema = z
  .string()
  .trim()
  .refine(
    (v) => VN_PHONE.test(v) || z.string().email().safeParse(v).success,
    'Enter a valid phone number or email address',
  );

export function isPhone(identifier: string): boolean {
  return VN_PHONE.test(identifier);
}

/**
 * Canonical form for phone comparisons — `+84912345678` and `0912345678` are
 * the same number, but a strict string match would treat them as different.
 * A no-op for anything that isn't `+84`-prefixed (emails included), so it's
 * safe to apply to either side of an identifier match unconditionally.
 */
export function normalizePhone(identifier: string): string {
  return identifier.startsWith('+84') ? `0${identifier.slice(3)}` : identifier;
}

/**
 * The one form a phone is kept, sent and matched in (ADR-0026, ADR-0044): spaces, dots, dashes, brackets, the unseen marks of a copied
 * contact (`\p{Cf}`) and `+84`, `84` or `+84 0` in front are how people write a number, not a different one. An unfinished number keeps its `84`.
 */
export const phoneKey = (phone: string) => phone.replace(/[\s.()\p{Pd}\p{Cf}]/gu, '').replace(/^\+?840?(?=[1-9]\d{8}$)/, '0');

/** A phone alone, where no email will do, however it is written: every form and request that takes one. It gives the clean number. */
export const phoneSchema = z.string().transform(phoneKey).refine(isPhone, 'Enter a valid phone number');

/** A member's gender, in the order the forms offer it: Nữ first, as the complete-profile frames draw it. */
export const genderSchema = z.enum(['female', 'male', 'other']);

export const userSchema = z.object({
  id: z.string(),
  phone: z.string(),
  email: z.string().email().optional(),
  name: z.string(),
  /** What a greeting calls the member ("Minh Anh"); without it the full name is used. */
  shortName: z.string().min(1).optional(),
  dob: z.string().optional(),
  /** Whether the birthday is saved for good: the backend refuses a second change. Absent reads as not locked; the page never infers it from `dob`. */
  dobLocked: z.boolean().optional(),
  avatarUrl: z.string().optional(),
  createdAt: z.string(),
  // Set automatically from whichever method a logged-in shopper's most
  // recent order paid with (M5.3, issue #20); checkout preselects it.
  preferredPaymentMethod: paymentMethodTypeSchema.optional(),
  gender: genderSchema.optional(),
  defaultRx: defaultRxSchema.optional(),
  // False for an account with no password: it sets a first password without a current one.
  hasPassword: z.boolean().optional(),
});

/** The password rule, stated once: at least 8 characters with a letter and a digit (ADR-0035). The form, the routes and the mock all read it. */
export const PASSWORD_MIN = 8;
export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters`)
  .regex(/\p{L}/u, 'Use at least one letter')
  .regex(/\d/, 'Use at least one digit');

/** Where a code is sent. Unasked, the backend sends by Zalo. */
export const otpChannelSchema = z.enum(['zalo', 'sms']);

/** Phone sign-up only (ADR-0021): no email, and the password is required. */
export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name'),
  phone: phoneSchema,
  password: passwordSchema,
  channel: otpChannelSchema.optional(),
});

export const loginSchema = z.object({
  identifier: identifierSchema,
  password: z.string().min(1, 'Enter your password'),
});

/** What a code proves the phone for. `lookup` (the Loyalty Lookup) signs nobody in. */
export const otpPurposeSchema = z.enum(['signup', 'login', 'reset', 'lookup']);

export const otpRequestSchema = z
  .object({
    identifier: identifierSchema,
    purpose: otpPurposeSchema,
    channel: otpChannelSchema.optional(),
  })
  .refine((r) => r.purpose !== 'lookup' || isPhone(r.identifier), { path: ['identifier'], message: 'A lookup code goes to a phone number' });

export const otpChallengeSchema = z.object({
  otpId: z.string(),
  expiresAt: z.string(),
  /** The channel the code went by, which may differ from the one asked for. */
  channel: otpChannelSchema,
  /** Mock mode only — the code that would have been sent. Never set upstream. */
  devCode: z.string().optional(),
});

/** How many digits a code has: the code step draws one box per digit. */
export const OTP_LENGTH = 6;

export const otpVerifySchema = z.object({
  otpId: z.string().min(1),
  code: z.string().regex(new RegExp(`^\\d{${OTP_LENGTH}}$`), `Enter the ${OTP_LENGTH}-digit code`),
});

export const otpVerifyResultSchema = z.union([
  z.object({ kind: z.literal('session'), user: userSchema }),
  z.object({ kind: z.literal('reset'), resetToken: z.string() }),
  z.object({ kind: z.literal('lookup'), lookupToken: z.string() }),
]);

export const passwordResetSchema = z.object({
  resetToken: z.string().min(1),
  newPassword: passwordSchema,
});

export type User = z.infer<typeof userSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type OtpPurpose = z.infer<typeof otpPurposeSchema>;
export type OtpChannel = z.infer<typeof otpChannelSchema>;
export type OtpRequestInput = z.infer<typeof otpRequestSchema>;
export type OtpChallenge = z.infer<typeof otpChallengeSchema>;
export type OtpVerifyInput = z.infer<typeof otpVerifySchema>;
export type OtpVerifyResult = z.infer<typeof otpVerifyResultSchema>;
export type PasswordResetInput = z.infer<typeof passwordResetSchema>;
