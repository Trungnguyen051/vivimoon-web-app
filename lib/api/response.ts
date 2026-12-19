import { NextResponse } from 'next/server';
import { HTTP_STATUS, type ApiError, type ErrorCode } from './schemas/common';

export function apiOk<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json({ ok: true as const, data }, init);
}

export function apiFail(
  code: ErrorCode,
  message: string,
  { status, ...extra }: Pick<ApiError, 'field' | 'triesLeft' | 'lockedUntil'> & { status?: number } = {},
): NextResponse {
  return NextResponse.json(
    { ok: false as const, error: { code, message, ...extra } },
    { status: status ?? HTTP_STATUS[code] },
  );
}
