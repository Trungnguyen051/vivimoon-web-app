/**
 * The Loyalty earn rule (GLOSSARY.md "Loyalty"). PROVISIONAL, pending
 * Vivimoon's real program design. Pricing is the only caller, so the points a
 * shopper is shown are the ones placement credits (ADR-0024).
 */

/** One point per 10.000₫ paid, rounded down. */
export const pointsEarnedFor = (paid: number) => Math.floor(paid / 10_000);
