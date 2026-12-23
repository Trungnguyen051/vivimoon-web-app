import { z } from 'zod';

export const apiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  field: z.string().optional(),
  /** Tries left before a lock: on `wrong_credentials` and `wrong_code`. */
  triesLeft: z.number().int().min(0).optional(),
  /** ISO time a lock ends: on `rate_limited`. */
  lockedUntil: z.string().datetime().optional(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
/** What an error may carry beside its code and message. */
export type ApiErrorDetails = Pick<ApiError, 'field' | 'triesLeft' | 'lockedUntil'>;

/** Wraps any payload schema in the shared success/failure envelope. */
export function envelopeSchema<T extends z.ZodTypeAny>(inner: T) {
  return z.discriminatedUnion('ok', [
    z.object({ ok: z.literal(true), data: inner }),
    z.object({ ok: z.literal(false), error: apiErrorSchema }),
  ]);
}

export const okEnvelopeSchema = z.object({ ok: z.literal(true) });

/** Error codes the frontend branches on. Anything else is treated as unknown. */
export const ERROR_CODES = [
  'validation_failed',
  'not_found',
  'unauthorized',
  'conflict',
  'rate_limited',
  'upstream_unavailable',
  'internal',
  'wrong_credentials',
  'wrong_code',
  'phone_registered',
  'no_account',
  'same_password',
  'phone_unverified',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export const HTTP_STATUS: Record<ErrorCode, number> = {
  validation_failed: 400,
  not_found: 404,
  unauthorized: 401,
  conflict: 409,
  rate_limited: 429,
  upstream_unavailable: 502,
  internal: 500,
  wrong_credentials: 401,
  wrong_code: 401,
  phone_registered: 409,
  no_account: 404,
  same_password: 409,
  phone_unverified: 403,
};
