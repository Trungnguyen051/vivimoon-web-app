import { vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locations } from '@/content/mock';

/** Stubs `fetch` with `inner`, with `GET /api/locations` answered from the mock's lists first. */
export function stubFetch(inner: (path: string, init?: RequestInit) => unknown) {
  vi.stubGlobal('fetch', (path: string, init?: RequestInit) => {
    if (!String(path).startsWith('/api/locations')) return inner(path, init);
    const province = new URL(path, 'http://x').searchParams.get('province');
    const data = province ? (locations[province] ?? []) : Object.keys(locations);
    return Promise.resolve(new Response(JSON.stringify({ ok: true, data }), { headers: { 'content-type': 'application/json' } }));
  });
}

/** Opens the Select labelled `label` and picks `name`, as a shopper does. */
export async function pick(label: string, name: string) {
  await userEvent.click(await screen.findByRole('combobox', { name: label }));
  await userEvent.click(await screen.findByRole('option', { name }));
}

/** Picks a province, then (given) its ward. */
export async function pickPlace(province: string, ward?: string) {
  await pick('Province / City', province);
  if (ward) await pick('Ward', ward);
}

/** Picks a Shipping Option card by its label (the options' labels come from the page's props). */
export async function pickShipping(label: string) {
  await userEvent.click(await screen.findByRole('radio', { name: label }));
}

/** Fills every required field and both choices, as a shopper does top to bottom (English dictionary). */
export async function fillCheckoutForm(opts: { shipping?: string; payment?: RegExp | string } = {}) {
  const { enter } = await import('@/tests/enter');
  await enter(screen.getByLabelText('Recipient name'), 'Alice Nguyen');
  await enter(screen.getByLabelText('Recipient phone'), '0912345678');
  await enter(screen.getByLabelText('Loyalty phone'), '0912345678');
  await pickPlace('Hồ Chí Minh', 'Bến Nghé');
  await enter(screen.getByLabelText('Street address'), '1 Le Loi');
  await pickShipping(opts.shipping ?? 'Express (1-2 hours)');
  await userEvent.click(screen.getByRole('radio', { name: opts.payment ?? /Cash on delivery/ }));
}
