import { z } from 'zod';
import { addressSchema } from './checkout';
import { paymentMethodTypeSchema } from './payments';
import { defaultRxSchema } from './rx';
import { passwordSchema, userSchema } from './auth';

/** The length a member's name may have, after trimming (the design writes 2 to 50); the backend owns the numbers, the form reads them from here. */
export const ACCOUNT_NAME_LENGTH = { min: 2, max: 50 } as const;
/** The server's clock is not the shopper's: allow today in the furthest-ahead zone (UTC+14), so a member's own today is never refused. */
const latestBirthday = () => new Date(Date.now() + 14 * 36e5).toISOString().slice(0, 10);
const NAME_LENGTH_MESSAGE = `Use ${ACCOUNT_NAME_LENGTH.min} to ${ACCOUNT_NAME_LENGTH.max} characters`;

/**
 * Phone is deliberately absent: the client checklist specifies it as the one
 * immutable field, so it is not expressible in a patch at all rather than
 * being accepted and then ignored.
 */
export const accountPatchSchema = z
  .object({
    name: z.string().trim().min(ACCOUNT_NAME_LENGTH.min, NAME_LENGTH_MESSAGE).max(ACCOUNT_NAME_LENGTH.max, NAME_LENGTH_MESSAGE).optional(),
    email: z.string().email('Enter a valid email address').optional(),
    dob: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD')
      .refine((day) => day <= latestBirthday(), 'Birthday cannot be after today')
      .optional(),
    password: passwordSchema.optional(),
    /** Required alongside `password` when the account has one (checked by the resource, which knows). */
    currentPassword: z.string().optional(),
    preferredPaymentMethod: paymentMethodTypeSchema.optional(),
    gender: userSchema.shape.gender,
    defaultRx: defaultRxSchema.optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), {
    message: 'Nothing to update',
  });

export type AccountPatch = z.infer<typeof accountPatchSchema>;

/** A shopper's saved shipping address (M3.3, issue #7) — `addressSchema` plus book-keeping fields. */
export const savedAddressSchema = addressSchema.extend({
  email: z.string().email().optional(),
  id: z.string(),
  isDefault: z.boolean(),
});

/** POST /api/account/addresses body — same shape as checkout's address, no id yet; `isDefault: true` makes it the default. */
/** `''` is "no email": on create it is not stored, on a patch it removes the one held. */
const addressEmail = z.union([z.literal(''), z.string().email()]).optional();

export const addressCreateSchema = addressSchema.extend({ email: addressEmail, isDefault: z.literal(true).optional() });

/** PATCH /api/account/addresses/:id body — any address field, and/or a default-promotion flag. */
export const addressPatchSchema = addressSchema
  .partial()
  .extend({ email: addressEmail, isDefault: z.literal(true).optional() })
  .refine((v) => Object.values(v).some((x) => x !== undefined), {
    message: 'Nothing to update',
  });

/** The most Addresses an account may save (the design writes 10); the backend owns the number. */
export const ADDRESS_LIMIT = 10;

export type SavedAddress = z.infer<typeof savedAddressSchema>;
export type AddressCreate = z.infer<typeof addressCreateSchema>;
export type AddressPatch = z.infer<typeof addressPatchSchema>;

/** POST /api/account/favorites body (M3.4, issue #8). */
export const favoriteCreateSchema = z.object({ productId: z.string().min(1) });
export type FavoriteCreate = z.infer<typeof favoriteCreateSchema>;

/** What every `/api/account/addresses` route answers: the Addresses and the limit. */
export type AddressList = { addresses: SavedAddress[]; limit: number };
