/** PROTOTYPE (#579). Times are the tokens of #310: base 250, slow 400, fly-to-cart 600; the rise and the step are the new values to choose. */
export const SETTINGS = {
  today: null,
  calm: { time: 600, rise: 24, step: 70, picture: 400 },
  balanced: { time: 400, rise: 16, step: 40, picture: 250 },
  quick: { time: 250, rise: 8, step: 20, picture: 150 },
} as const;
export type Mode = keyof typeof SETTINGS;
export const COOKIE = 'proto-arrival';
export const modeOf = (value?: string): Mode => (value && value in SETTINGS ? (value as Mode) : 'balanced');
