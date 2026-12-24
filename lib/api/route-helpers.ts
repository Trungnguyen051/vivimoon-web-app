import type { z } from 'zod';
import { cookies } from 'next/headers';
import { apiFail } from './response';
import { AuthError } from './resources/auth';
import { sessionCookieOptions, signSession } from '@/lib/auth/cookie';
import { SESSION_COOKIE } from '@/lib/auth/session-cookie';
import { QUIZ_CLOSED_COOKIE } from '@/lib/products/listing-marks';

/** Parses a JSON body against a schema, returning a 400 envelope on failure. */
export async function parseBody<T extends z.ZodTypeAny>(
  request: Request,
  schema: T,
): Promise<{ ok: true; data: z.infer<T> } | { ok: false; response: Response }> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return { ok: false, response: apiFail('validation_failed', 'Expected a JSON body') };
  }
  return parseWith(schema, json);
}

/** Parses a request's query string against a schema, returning a 400 envelope on failure. */
export function parseQuery<T extends z.ZodTypeAny>(
  request: Request,
  schema: T,
): { ok: true; data: z.infer<T> } | { ok: false; response: Response } {
  return parseWith(schema, Object.fromEntries(new URL(request.url).searchParams));
}

function parseWith<T extends z.ZodTypeAny>(
  schema: T,
  input: unknown,
): { ok: true; data: z.infer<T> } | { ok: false; response: Response } {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      ok: false,
      response: apiFail('validation_failed', first.message, {
        field: first.path.length > 0 ? first.path.join('.') : undefined,
      }),
    };
  }
  return { ok: true, data: parsed.data };
}

/** Maps a thrown AuthError to its envelope; rethrows anything unexpected. */
export function authErrorResponse(error: unknown): Response {
  if (error instanceof AuthError) return apiFail(error.code, error.message, error.details);
  throw error;
}

/** Every sign-in ends here, whatever proved the shopper; a closed quiz card comes back with it (ADR 0036). */
export async function startSession(userId: string): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, signSession(userId), sessionCookieOptions());
  jar.delete(QUIZ_CLOSED_COOKIE);
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
