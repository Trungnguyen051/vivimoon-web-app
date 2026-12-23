import { fold, foldedWords } from './fold';

/** A run of a text, and whether it is one of the typed words. */
export type MatchedPart = { text: string; matched: boolean };

/**
 * Splits a text into runs that are, or are not, one of the typed words, wherever they appear,
 * ignoring accents and capitals as the Search does. Joined, the runs are the text as written.
 */
export function matchedParts(text: string, query: string): MatchedPart[] {
  // Folded a letter at a time, so each folded letter knows where it stood in the text.
  let folded = '';
  const at: number[] = [];
  let index = 0;
  for (const letter of text) {
    const f = fold(letter);
    folded += f;
    at.push(...new Array<number>(f.length).fill(index));
    index += letter.length;
  }

  const matched = new Array<boolean>(text.length).fill(false);
  for (const word of foldedWords(query)) {
    for (let from = folded.indexOf(word); from !== -1; from = folded.indexOf(word, from + 1)) {
      matched.fill(true, at[from], at[from + word.length] ?? text.length);
    }
  }

  const parts: MatchedPart[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = parts.at(-1);
    if (last?.matched === matched[i]) last.text += text[i];
    else parts.push({ text: text[i], matched: matched[i] });
  }
  return parts;
}
