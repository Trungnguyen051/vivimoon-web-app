import { afterEach, describe, expect, it, vi } from 'vitest';
import { cookies } from 'next/headers';
import { sessionCookieOptions } from '@/lib/auth/cookie';
import { clearQuizClosed, markQuizClosed, QUIZ_CLOSED_COOKIE, readListingMarks } from './listing-marks';

vi.mock('next/headers', () => import('@/tests/browser-cookies'));

/** The reader, given one cookie as the server's jar gives it. */
const read = (value: string | undefined) =>
  readListingMarks({ get: (name) => (name === QUIZ_CLOSED_COOKIE && value !== undefined ? { value } : undefined) });

describe('the product list’s marks (spec #526, answers 21 and 22)', () => {
  afterEach(() => {
    clearQuizClosed();
    vi.restoreAllMocks();
  });

  it('reads the closed mark', () => {
    expect(read('1')).toEqual({ quizClosed: true });
  });

  it.each([undefined, '', '0', 'true', '11', ' 1', '%31', '{"a":1}'])('reads a missing or malformed cookie (%j) as not closed', (value) => {
    expect(read(value)).toEqual({ quizClosed: false });
  });

  it.each([true, false])('the server reads what the browser wrote, until it is cleared (member: %s)', async (member) => {
    markQuizClosed(member);
    expect(readListingMarks(await cookies())).toEqual({ quizClosed: true });
    clearQuizClosed();
    expect(readListingMarks(await cookies())).toEqual({ quizClosed: false });
  });

  it('lasts as long as the sign-in for a member, and ends with the browser for a guest', () => {
    const written = vi.spyOn(document, 'cookie', 'set');
    markQuizClosed(true);
    expect(written.mock.lastCall![0]).toMatch(new RegExp(`; max-age=${sessionCookieOptions().maxAge}$`));
    markQuizClosed(false);
    expect(written.mock.lastCall![0]).not.toMatch(/max-age|expires/i);
  });
});
