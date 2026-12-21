// Arrival is the shop's calendar (Vietnam), written dd/mm in both locales as on the wireframe.
const ARRIVAL_FORMAT = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
const DAY_MS = 24 * 60 * 60 * 1000;

/** "02/10": the day a parcel sent at `from` (ms) arrives, `etaDays` later. */
export function arrivalDate(from: number, etaDays: number): string {
  return ARRIVAL_FORMAT.format(new Date(from + etaDays * DAY_MS));
}
