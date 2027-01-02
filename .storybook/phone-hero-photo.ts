import photo from './hero-eyessence-750.jpg';

/**
 * Products Home's 2881px hero photo at 750px, twice a phone's width, for every phone story that shows it.
 * A story serves a picture at its full size, and the test's Chromium shrinks this one to a phone in two ways, sharp or soft,
 * so the pictures differed from run to run (at 1440px too). The shop itself serves a phone a small copy.
 */
export const PHONE_HERO_PHOTO = photo.src;
