import { describe, it, expect } from 'vitest';
import { shortName } from './reviews';

describe('shortName', () => {
  it.each([
    ['Nguyễn Văn Trung', 'Trung N.'],
    ['Nguyễn Thị Mai', 'Mai N.'],
    ['  trần   linh ', 'linh T.'],
    ['Madonna', 'Madonna'],
  ])('shows %s as %s', (full, short) => {
    expect(shortName(full)).toBe(short);
  });
});
