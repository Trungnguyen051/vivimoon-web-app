import { NextResponse } from 'next/server';
import { HTTP_STATUS, type ApiErrorDetails, type ErrorCode } from './schemas/common';

export function apiOk<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json({ ok: true as const, data }, init);
}

export function apiFail(
  code: ErrorCode,
  message: string,
  { status, ...extra }: ApiErrorDetails & { status?: number } = {},
): NextResponse {
  return NextResponse.json(
    { ok: false as const, error: { code, message, ...extra } },
    { status: status ?? HTTP_STATUS[code] },
  );
}
