import type { MakeupLook } from '@/lib/api/schemas/editorial';

/**
 * PROVISIONAL, until Vivimoon supplies its own looks. The first four pictures are the ones the frames draw (`1090:1381`,
 * `1141:12574`); the titles follow the drawn "Look tự nhiên đi làm", which the frames repeat on every card. The videos are the
 * sample clips VIVIMOON TV uses, so none shows the look on its card, and the lens is a plausible pairing, not a stylist's.
 *
 * Five, as the desktop frame draws, and the last has no video, so both states show.
 *
 * These live beside the Article fixtures rather than in the dictionary because they are content: a look's title is authored per
 * locale the way an Article's is.
 */
export const makeupLooks: MakeupLook[] = [
  {
    id: 'natural-work',
    image: '/images/makeup-looks/look-1.jpg',
    video: '/videos/tv-1.webm',
    title: { vi: 'Look tự nhiên đi làm', en: 'A natural look for work' },
    lensName: 'Honey Latte',
    productSlug: 'honey-latte',
  },
  {
    id: 'soft-gray-class',
    image: '/images/makeup-looks/look-2.jpg',
    video: '/videos/tv-2.webm',
    title: { vi: 'Look xám nhẹ đi học', en: 'A soft gray look for class' },
    lensName: 'Savage Gray',
    productSlug: 'savage-gray',
  },
  {
    id: 'peach-date',
    image: '/images/makeup-looks/look-3.jpg',
    video: '/videos/tv-3.webm',
    title: { vi: 'Look hồng đào hẹn hò', en: 'A peach look for a date' },
    lensName: 'Peach Bloom',
    productSlug: 'peach-bloom',
  },
  {
    id: 'cool-weekend',
    image: '/images/makeup-looks/look-4.jpg',
    video: '/videos/tv-4.webm',
    title: { vi: 'Look tông lạnh dạo phố', en: 'A cool-toned look for a day in town' },
    lensName: 'Slayed Gray',
    productSlug: 'slayed-gray',
  },
  {
    id: 'blush-day-out',
    image: '/images/makeup-natural.jpg',
    title: { vi: 'Look má hồng đi chơi', en: 'A blush look for a day out' },
    lensName: 'Rosy Mocha',
    productSlug: 'rosy-mocha',
  },
];
