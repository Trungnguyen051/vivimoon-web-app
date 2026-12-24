import { expect, it } from 'vitest';
import { holdsPrivate } from './private-words';

it.each([
  'VVM-8K2QZ7M4T1XW9B3C', 'vvm-8k2qz7m4t1xw9b3c', '#VVM8K2QZ7M4T1XW9B3C', 'V V M 8K2QZ7M4', 'đơn VVM-8K2Q', '8K2QZ7M4T1XW9B3C', 'SPXVN0123456789',
  '0912345678', '+84912345678', '84 912 345 678', '0912.345.678', '(091) 234-5678', 'gọi 0912 345 678 nhé', '912345678', '０９１２３４５６７８',
  'mai@example.com',
  '-3.25', 'lens cận -3', '−4,50', 'cận 3.25', 'lens 2,5', 'cận 3 độ', '3độ', '5 do', '+1.00', '10.00',
])('holds "%s" back', (words) => expect(holdsPrivate(words)).toBe(true));

it.each([
  'gray', 'kính râm', 'Đeo lens', 'lens 1 ngày', '1-day', 'HZM-BR-30', '14.2mm', 'giảm 50%', 'lens 3 tháng', '100.000', 'Hazel 2 đôi', 'lens dưới 200000', 'hydrogel 38% 14.5', 'top 10 dom',
])('lets "%s" go', (words) => expect(holdsPrivate(words)).toBe(false));
