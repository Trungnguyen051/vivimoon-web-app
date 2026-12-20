/**
 * A writer's public name: given name plus family initial ("Nguyễn Văn Trung" → "Trung N."). Vietnamese
 * names put the family name first; a single-word name shows as given.
 */
export function shortName(fullName: string): string {
  const words = fullName.trim().split(/\s+/);
  return words.length < 2 ? words[0] : `${words.at(-1)} ${words[0].charAt(0).toUpperCase()}.`;
}
