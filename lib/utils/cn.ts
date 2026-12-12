import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// The kit's text styles (#270) are font sizes; unregistered, they merge as text colours.
const twMerge = extendTailwindMerge({
  extend: { classGroups: { 'font-size': [{ text: [(value: string) => /^(title|body)-\d+$/.test(value)] }] } },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
