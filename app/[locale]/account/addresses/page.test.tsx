import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { atWidth } from '@/tests/at-width';
import { SessionEnded } from '../session-ended';
import AddressesPage from './page';

const selfFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/server-fetch', () => ({ fetchViaSelf: selfFetch }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/vi/account/addresses',
  notFound: vi.fn(),
}));

const dict = getDictionary('vi');
/** The page as the server draws it for a member with one Address. */
const pageOf = (id: string, recipient: string) => {
  const address = { id: `a-${id}`, recipient, phone: '0911222333', line1: '1 Phố Huế', ward: 'Phường Ba Đình', province: 'Hà Nội', isDefault: true };
  const user = { id, phone: '0911222333', name: recipient, createdAt: '2026-01-15T09:00:00.000Z' };
  selfFetch.mockImplementation(async (path: string) => Response.json({ ok: true, data: path === '/api/account' ? user : { addresses: [address], limit: 10 } }));
  return AddressesPage({ params: Promise.resolve({ locale: 'vi' }) });
};

beforeEach(() => atWidth(true));

describe('the address page', () => {
  it('shows the Addresses of another member who signs in over it, and none of the last one’s (B4)', async () => {
    const { rerender } = render(await pageOf('u-001', 'Nhà của An'));
    await userEvent.click(screen.getByRole('button', { name: dict.addresses.add }));
    rerender(await pageOf('u-002', 'Nhà của Bình'));
    expect(screen.getByText('Nhà của Bình')).toBeInTheDocument();
    expect(screen.queryByText('Nhà của An')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps the form the same member has open when they sign in again', async () => {
    const { rerender } = render(await pageOf('u-001', 'Nhà của An'));
    await userEvent.click(screen.getByRole('button', { name: dict.addresses.add }));
    rerender(await pageOf('u-001', 'Nhà của An'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('is the signed-out page when no session is known', async () => {
    selfFetch.mockImplementation(async () => Response.json({ ok: false, error: { code: 'unauthorized', message: 'x' } }, { status: 401 }));
    expect(await AddressesPage({ params: Promise.resolve({ locale: 'vi' }) })).toEqual(<SessionEnded />);
  });
});
