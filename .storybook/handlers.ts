import { http, HttpResponse, type HttpHandler } from 'msw';
import { catalog } from '@/lib/api/resources/catalog';
import { pricing, PricingError } from '@/lib/api/resources/pricing';
import { locations } from '@/lib/api/resources/locations';
import { account } from '@/lib/api/resources/account';
import { AddressError } from '@/lib/api/resources/account/mock';
import { auth } from '@/lib/api/resources/auth';
import { AuthError } from '@/lib/api/resources/auth/mock';
import { search } from '@/lib/api/resources/search';
import { loyalty } from '@/lib/api/resources/loyalty';
import { newsletter } from '@/lib/api/resources/newsletter';
import { orders } from '@/lib/api/resources/orders';
import { OrderError } from '@/lib/api/resources/orders/mock';
import { vouchers } from '@/lib/api/resources/vouchers';
import { VoucherSaveError } from '@/lib/api/resources/vouchers/mock';
import { accountPatchSchema, addressCreateSchema, addressPatchSchema } from '@/lib/api/schemas/account';
import { otpRequestSchema, otpVerifySchema } from '@/lib/api/schemas/auth';
import { loyaltyLookupRequestSchema } from '@/lib/api/schemas/loyalty';
import { priceCartRequestSchema, voucherSaveSchema } from '@/lib/api/schemas/cart';
import { subscribeRequestSchema } from '@/lib/api/schemas/newsletter';
import { cancelRequestSchema } from '@/lib/api/schemas/orders';
import { productQuerySchema } from '@/lib/api/schemas/catalog';
import { searchSuggestQuerySchema } from '@/lib/api/schemas/search';
import { HTTP_STATUS, type ErrorCode } from '@/lib/api/schemas/common';
import { useSessionStore } from '@/features/session/session-store';
import type { z } from 'zod';

/**
 * The browser-side reads and writes a story can trigger, answered from the same house mocks the app's route
 * handlers call (`lib/api/resources/*`), in the same `{ ok, data }` envelope. A story overrides one with
 * `msw.use(...)` in its `beforeEach` (see `failPricing`); anything else a story needs is added here, not
 * written as JSON in the story. The route files themselves import `next/headers`, which a browser cannot,
 * so these are thin copies of them: schema, then resource call, then the envelope. The signed-in shopper is
 * the session store's user, where the real routes read the session cookie.
 */
const ok = (data: unknown) => HttpResponse.json({ ok: true, data });
export const fail = (code: ErrorCode, message: string, extra: Record<string, unknown> = {}) =>
  HttpResponse.json({ ok: false, error: { code, message, ...extra } }, { status: HTTP_STATUS[code] });

/** When a story's Loyalty Lookup was read: 09:30 · 12/11/2026 in Vietnam, as `1007:3317` draws it. */
export const LOOKED_UP_AT = '2026-11-12T02:30:00.000Z';

const sessionUserId = () => useSessionStore.getState().user?.id ?? null;

/** The schema's parse of `input`, or the 400 envelope the routes' `parseBody`/`parseQuery` send. */
function parsed<T extends z.ZodTypeAny>(schema: T, input: unknown): { data: z.infer<T> } | { response: Response } {
  const result = schema.safeParse(input);
  if (result.success) return { data: result.data };
  const issue = result.error.issues[0];
  return { response: fail('validation_failed', issue.message, { field: issue.path.join('.') || undefined }) };
}

/** The request's JSON body parsed by `schema`, or the 400 envelope `parseBody` sends for a body that is not JSON. */
async function parsedBody<T extends z.ZodTypeAny>(schema: T, request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return { response: fail('validation_failed', 'Expected a JSON body') };
  }
  return parsed(schema, json);
}

/** The signed-in member's own order, or the envelope the order routes answer with: `unauthorized`, or `not_found` for another member's. */
async function ownOrder(id: string) {
  const userId = sessionUserId();
  if (!userId) return { response: fail('unauthorized', 'Sign in to change this order') };
  const order = await orders.get(id);
  return !order || order.userId !== userId ? { response: fail('not_found', 'Order not found') } : { order };
}

const authError = (error: unknown) => {
  if (error instanceof AuthError) return fail(error.code, error.message, error.details);
  throw error;
};

/** The code the last request sent: what the shopper reads on their phone. A story types it, and no picture draws it. */
export let sentCode = '';

const addressError = (error: unknown) => {
  if (error instanceof AddressError) return fail(error.code, error.message);
  throw error;
};

export const handlers: HttpHandler[] = [
  http.post('/api/cart/price', async ({ request }) => {
    const body = await parsedBody(priceCartRequestSchema, request);
    if ('response' in body) return body.response;
    try {
      return ok(await pricing.priceCart(body.data, sessionUserId()));
    } catch (error) {
      if (error instanceof PricingError) return fail(error.code, error.message);
      throw error;
    }
  }),

  http.get('/api/products', async ({ request }) => {
    const query = parsed(productQuerySchema, Object.fromEntries(new URL(request.url).searchParams));
    return 'response' in query ? query.response : ok(await catalog.getListing(query.data));
  }),

  // What the search panel suggests while typing.
  http.get('/api/search/suggest', async ({ request }) => {
    const query = parsed(searchSuggestQuerySchema, Object.fromEntries(new URL(request.url).searchParams));
    return 'response' in query ? query.response : ok(await search.getSuggestions(query.data));
  }),

  // The Knowledge list's newsletter form.
  http.post('/api/newsletter', async ({ request }) => {
    const body = await parsedBody(subscribeRequestSchema, request);
    return 'response' in body ? body.response : ok(await newsletter.subscribe(body.data));
  }),

  http.get('/api/locations', async ({ request }) => {
    const province = new URL(request.url).searchParams.get('province');
    if (province === '') return fail('validation_failed', 'province must not be empty', { field: 'province' });
    return ok(province ? await locations.wards(province) : await locations.provinces());
  }),

  // Asked before a save on a member's page (`useMemberRequest`).
  http.get('/api/auth/session', () => ok({ user: useSessionStore.getState().user })),

  // The account read the change-password pop-up makes to learn whether the account has a password.
  http.get('/api/account', async () => {
    const userId = sessionUserId();
    return userId ? ok(await account.get(userId)) : fail('unauthorized', 'Sign in to view your account');
  }),

  // Account info's save and the change-password pop-up's send. The mock locks a birthday once saved and answers a wrong current password and a lock, as the route's resource call does.
  http.patch('/api/account', async ({ request }) => {
    const userId = sessionUserId();
    if (!userId) return fail('unauthorized', 'Sign in to update your account');
    const body = await parsedBody(accountPatchSchema, request);
    if ('response' in body) return body.response;
    try {
      return ok(await account.update(userId, body.data));
    } catch (error) {
      return authError(error);
    }
  }),

  // The code step's two calls. As outside mock mode, the answer carries no `devCode`: it is random, and a picture must not move.
  http.post('/api/auth/otp/request', async ({ request }) => {
    const body = await parsedBody(otpRequestSchema, request);
    if ('response' in body) return body.response;
    try {
      const { devCode = '', ...challenge } = await auth.requestOtp(body.data);
      sentCode = devCode;
      return ok(challenge);
    } catch (error) {
      return authError(error);
    }
  }),
  http.post('/api/auth/otp/verify', async ({ request }) => {
    const body = await parsedBody(otpVerifySchema, request);
    if ('response' in body) return body.response;
    try {
      return ok(await auth.verifyOtp(body.data));
    } catch (error) {
      return authError(error);
    }
  }),
  // The Loyalty Lookup: the signed-in member's own phone, or one a code unlocked; any other is `phone_unverified`. Its time is the frames', as a picture must not move.
  http.post('/api/loyalty/lookup', async ({ request }) => {
    const body = await parsedBody(loyaltyLookupRequestSchema, request);
    if ('response' in body) return body.response;
    const result = await loyalty.lookup(body.data, sessionUserId());
    return result ? ok({ ...result, updatedAt: LOOKED_UP_AT }) : fail('phone_unverified', 'Verify this phone to see its member tier');
  }),

  http.get('/api/checkout', async () => {
    const userId = sessionUserId();
    return userId ? ok(await orders.checkoutRead(userId)) : fail('unauthorized', 'Sign in to fill in your checkout');
  }),

  http.get('/api/account/addresses', async () => {
    const userId = sessionUserId();
    return userId ? ok(await account.listAddresses(userId)) : fail('unauthorized', 'Sign in to view your addresses');
  }),
  http.post('/api/account/addresses', async ({ request }) => {
    const userId = sessionUserId();
    if (!userId) return fail('unauthorized', 'Sign in to add an address');
    const body = await parsedBody(addressCreateSchema, request);
    if ('response' in body) return body.response;
    try {
      return ok(await account.addAddress(userId, body.data));
    } catch (error) {
      return addressError(error);
    }
  }),
  http.patch('/api/account/addresses/:id', async ({ request, params }) => {
    const userId = sessionUserId();
    if (!userId) return fail('unauthorized', 'Sign in to update your address');
    const body = await parsedBody(addressPatchSchema, request);
    if ('response' in body) return body.response;
    try {
      return ok(await account.patchAddress(userId, String(params.id), body.data));
    } catch (error) {
      return addressError(error);
    }
  }),
  http.delete('/api/account/addresses/:id', async ({ params }) => {
    const userId = sessionUserId();
    if (!userId) return fail('unauthorized', 'Sign in to delete your address');
    try {
      return ok(await account.deleteAddress(userId, String(params.id)));
    } catch (error) {
      return addressError(error);
    }
  }),

  // The Voucher Wallet's "Lưu voucher": the mock keeps the saved code for the signed-in member, or answers not_found / conflict as the route does.
  http.post('/api/vouchers', async ({ request }) => {
    const userId = sessionUserId();
    if (!userId) return fail('unauthorized', 'Sign in to save a voucher');
    const body = await parsedBody(voucherSaveSchema, request);
    if ('response' in body) return body.response;
    try {
      return ok(await vouchers.save(userId, body.data.code));
    } catch (error) {
      if (error instanceof VoucherSaveError) return fail(error.code, error.message);
      throw error;
    }
  }),

  // The order's "Huỷ đơn hàng" pop-up: the reason is checked as the route does; the mock refuses an order that cannot be cancelled with `conflict`.
  http.post('/api/orders/:id/cancel', async ({ request, params }) => {
    if (!sessionUserId()) return fail('unauthorized', 'Sign in to cancel this order');
    const body = await parsedBody(cancelRequestSchema, request);
    if ('response' in body) return body.response;
    const own = await ownOrder(String(params.id));
    if ('response' in own) return own.response;
    try {
      return ok(await orders.cancel(own.order.id));
    } catch (error) {
      if (error instanceof OrderError) return fail(error.code, error.message);
      throw error;
    }
  }),
  // "Đã nhận được hàng": a shipped or out-for-delivery order becomes delivered, anything else is `conflict`.
  http.post('/api/orders/:id/received', async ({ params }) => {
    const own = await ownOrder(String(params.id));
    if ('response' in own) return own.response;
    try {
      return ok(await orders.received(own.order.id));
    } catch (error) {
      if (error instanceof OrderError) return fail(error.code, error.message);
      throw error;
    }
  }),
];
