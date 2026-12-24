import { expect, it } from 'vitest';
import { holdsPrivate } from './private-words';

it.each([
  'VVM-8K2QZ7M4T1XW9B3C', 'vvm-8k2qz7m4t1xw9b3c', '#VVM8K2QZ7M4T1XW9B3C', 'V V M 8K2QZ7M4', '8K2QZ7M4 T1XW9B3C', '8K2QZ7M4', 'đơn VVM-8K2Q', '8K2QZ7M4T1XW9B3C', 'SPXVN0123456789',
  '0912345678', '+84912345678', '84 912 345 678', '0912.345.678', '(091) 234-5678', 'gọi 0912 345 678 nhé', '912345678', '0912.000.000', '912.000.000', '０９１２３４５６７８',
  'mai@example.com',
  'cận 3', 'lens cận 3', 'can 3', 'cận thị 3', 'cận-3', 'cận 3.0', 'cận 300', 'độ 3', 'loạn 1', 'viễn 2', 'sph 3', '3 diop', '3 rưỡi', '3 do',
  '-3.25', 'lens cận -3', '−4,50', 'cận 3.25', 'lens 2,5', 'cận 3 độ', '3độ', '5 do', '+1.00', '10.00',
])('holds "%s" back', (words) => expect(holdsPrivate(words)).toBe(true));

it.each([
  'gray', 'kính râm', 'Đeo lens', 'lens 1 ngày', '1-day', 'HZM-BR-30', '14.2mm', '8.5mm', '1,5 triệu', 'giảm 50%', 'sale -50%', 'lens nâu - 1 ngày', 'lens cận 1 ngày', 'lens cận 30 ngày', 'lens cận 2 tuần', 'cận thị',
  '100.000-200.000', 'lens 100.000 - 200.000', 'lens 100k - 200k', 'lens1thang', 'lens6thang', 'sandkiss30', 'lens độ', 'lens đỏ 14.2mm', 'lens 3 tháng', '100.000', 'Hazel 2 đôi', 'lens dưới 200000', 'hydrogel 38% 14.5', 'top 10 dom',
])('lets "%s" go', (words) => expect(holdsPrivate(words)).toBe(false));
