import type { Order } from '@/lib/api/schemas/orders';
import { readAccount } from '../../read-account';

/** One order of the member. The layout, the page and its title ask alike: React sends one request for them (same address, same cookies). */
export const readOrder = (id: string) => readAccount<Order>(`/api/orders/${encodeURIComponent(id)}`);
