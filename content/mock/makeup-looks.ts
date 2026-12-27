import type { TvItem } from '@/lib/api/schemas/discovery';
import { brownTag } from './products-home';

/**
 * PROVISIONAL, until Vivimoon supplies its own looks. The first four pictures are the ones the frames draw (`1090:1370`,
 * `1141:12569`), which are VIVIMOON TV's, and the videos are its sample clips; the lens is a plausible pairing, not a stylist's.
 *
 * Five, one more than desktop shows at once, and the last has no video, so both states show.
 */
export const makeupLooks: (Omit<TvItem, 'product'> & { productId: string })[] = [
  {
    id: 'natural-work', productId: 'p-honey-latte', video: '/videos/tv-1.webm', poster: '/images/products-home/tv-1.jpg',
    tags: [{ label: { vi: '3 tháng', en: '3 months' } }, { label: { vi: 'Màu nâu', en: 'Brown' }, color: brownTag }],
  },
  {
    id: 'soft-gray-class', productId: 'p-savage-gray', video: '/videos/tv-2.webm', poster: '/images/products-home/tv-2.jpg',
    tags: [{ label: { vi: '6 tháng', en: '6 months' } }, { label: { vi: 'Màu xám', en: 'Gray' } }],
  },
  {
    id: 'peach-date', productId: 'p-peach-bloom', video: '/videos/tv-3.webm', poster: '/images/products-home/tv-3.jpg',
    tags: [{ label: { vi: '1 ngày', en: '1 day' } }, { label: { vi: 'Màu nâu', en: 'Brown' }, color: brownTag }],
  },
  {
    id: 'cool-weekend', productId: 'p-slayed-gray', video: '/videos/tv-4.webm', poster: '/images/products-home/tv-4.jpg',
    tags: [{ label: { vi: '6 tháng', en: '6 months' } }, { label: { vi: 'Màu xám', en: 'Gray' } }],
  },
  {
    id: 'blush-day-out', productId: 'p-rosy-mocha', poster: '/images/makeup-natural.jpg',
    tags: [{ label: { vi: '1 tháng', en: '1 month' } }, { label: { vi: 'Màu nâu', en: 'Brown' }, color: brownTag }],
  },
];
