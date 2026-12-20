import type { z } from 'zod';
import { cookies } from 'next/headers';
import { apiFail } from './response';
import { AuthError } from './resources/auth';
import { SESSION_COOKIE, sessionCookieOptions, signSession } from '@/lib/auth/cookie';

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

export async function startSession(userId: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, signSession(userId), sessionCookieOptions());
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
