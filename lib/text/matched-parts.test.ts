import { describe, it, expect } from 'vitest';
import { matchedParts } from './matched-parts';

const matched = (text: string, query: string) => matchedParts(text, query).filter((p) => p.matched).map((p) => p.text);

describe('matchedParts', () => {
  it('finds the typed words every time they appear', () => {
    expect(matchedParts('Savage Gray hay Slayed Gray', 'gray')).toEqual([
      { text: 'Savage ', matched: false },
      { text: 'Gray', matched: true },
      { text: ' hay Slayed ', matched: false },
      { text: 'Gray', matched: true },
    ]);
  });

  it.each([
    ['capitals', 'lens Gray', 'GRAY', ['Gray']],
    ['accents typed or not, đ among them', 'Mắt nhạy cảm có đeo lens màu', 'deo mau', ['đeo', 'màu']],
    ['accents typed where the text has none', 'Lens Gray', 'lẹns', ['Lens']],
    ['a text whose accents are separate marks', 'đeo màu'.normalize('NFD'), 'mau', ['màu'.normalize('NFD')]],
    ['a word inside another', 'Makeup hợp', 'make', ['Make']],
    ['words that overlap', 'Lens', 'len ens', ['Lens']],
    ['a word after an emoji', '😀 Gray', 'gray', ['Gray']],
  ])('ignores or handles %s', (_, text, query, expected) => {
    expect(matched(text, query)).toEqual(expected);
  });

  it.each(['tím', '', '  '])('leaves a text with no match in one plain run (%j)', (query) => {
    expect(matchedParts('Lens Gray', query)).toEqual([{ text: 'Lens Gray', matched: false }]);
  });

  it('keeps the text as written', () => {
    const text = 'Đeo lens 😀 màu İ gì?';
    expect(matchedParts(text, 'deo i').map((p) => p.text).join('')).toBe(text);
  });
});
