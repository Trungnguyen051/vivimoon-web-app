import type { CountedTile, FeaturedLens, HeroSlide, PictureTile, Picture, TvItem, Vibe } from '@/lib/api/schemas/discovery';

/**
 * PROVISIONAL — owner: Vivimoon. What the Products Home read returns in the mock (spec #365), as
 * the frames draw it (desktop `1094:5673`, mobile `1122:169`). Lenses are named by id and tiles
 * carry no count: the mock adapter fills in the products and counts each tile's filter in the
 * catalog, so a count always matches the list its tile opens.
 */
const P = '/images/products-home';

export const heroSlides: HeroSlide[] = [
  {
    id: 'eyessence',
    picture: { src: `${P}/hero-eyessence.jpg`, alt: { vi: 'Bộ sưu tập mới Eyessence', en: 'New collection: Eyessence' } },
    href: '/collection/new-arrivals',
  },
  {
    id: 'sale',
    picture: { src: '/images/hero-1.jpg', alt: { vi: 'Lens đang giảm giá', en: 'Lenses on sale' } },
    href: '/collection/sale',
  },
  {
    id: 'bestsellers',
    picture: { src: '/images/hero-2.jpg', alt: { vi: 'Lens bán chạy', en: 'Best-selling lenses' } },
    href: '/collection/bestsellers',
  },
];

/** The drawn seven of "Đổi lens, đổi vibe" (Figma `2788:70719`): one picture, then another six times. */
export const vibes: Vibe[] = Array.from({ length: 7 }, (_, i) => ({
  id: `vibe-${i + 1}`,
  picture: i === 0
    ? { src: `${P}/vibe-bride.jpg`, alt: { vi: 'Cô dâu đeo lens', en: 'A bride wearing lenses' } }
    : { src: `${P}/vibe-school.jpg`, alt: { vi: 'Nữ sinh đeo lens', en: 'A student wearing lenses' } },
}));

/** The drawn four Occasions (Figma `1094:5687`), each an option of Dịp sử dụng. */
export const occasions: PictureTile[] = ([
  ['daily', 'Hằng ngày', 'Every day'],
  ['graduation', 'Kỷ yếu', 'Yearbook'],
  ['party', 'Dự tiệc', 'Party'],
  ['wedding', 'Cô dâu', 'Bride'],
] as const).map(([id, vi, en]) => ({
  id, label: { vi, en }, image: `${P}/occ-${id}.jpg`, filter: { group: 'occasion', option: id },
}));

/** The drawn four looks (Figma `1094:5729`), each an option of Phong cách makeup. */
export const makeupLooks: PictureTile[] = ([
  ['natural', 'Trong trẻo, tự nhiên', 'Fresh and natural'],
  ['pink', 'Tông hồng', 'Pink tones'],
  ['orange', 'Tông cam', 'Orange tones'],
  ['smoky', 'Tông nâu Tây', 'Western brown tones'],
] as const).map(([id, vi, en]) => ({
  id, label: { vi, en }, image: `${P}/look-${id}.jpg`, filter: { group: 'makeupStyle', option: id },
}));

const lenses = (...n: number[]) => n.map((i) => `${P}/lens-${i}.png`);

/** The drawn five colour tiles (Figma `1094:5744`). "Không màu" opens the Màu sắc option "Trong suốt". */
export const colorTiles: Omit<CountedTile, 'count'>[] = [
  { id: 'brown', label: { vi: 'Nâu', en: 'Brown' }, images: lenses(1, 2, 3), filter: { group: 'color', option: 'brown' } },
  { id: 'black', label: { vi: 'Đen', en: 'Black' }, images: lenses(4, 5, 6), filter: { group: 'color', option: 'black' } },
  { id: 'gray', label: { vi: 'Xám', en: 'Gray' }, images: lenses(7, 8, 9), filter: { group: 'color', option: 'gray' } },
  { id: 'vivid', label: { vi: 'Sặc sỡ', en: 'Vivid' }, images: lenses(10, 11, 12), filter: { group: 'color', option: 'vivid' } },
  { id: 'clear', label: { vi: 'Không màu', en: 'Clear' }, images: [`${P}/lens-clear.png`], filter: { group: 'color', option: 'clear' } },
];

/** The drawn four duration tiles: a number and a unit, which the tile sets in two sizes. */
export const durationTiles: Omit<CountedTile, 'count'>[] = ([
  ['daily', '1 Ngày', '1 Day'],
  ['monthly', '1 Tháng', '1 Month'],
  ['threeMonth', '3 Tháng', '3 Months'],
  ['sixMonth', '6 Tháng', '6 Months'],
] as const).map(([id, vi, en]) => ({ id, label: { vi, en }, images: [], filter: { group: 'replacement', option: id } }));

export const featuredLenses: (Omit<FeaturedLens, 'product'> & { productId: string })[] = [
  {
    productId: 'p-aqua-daily',
    eyebrow: { vi: 'Sản phẩm mới', en: 'New in' },
    text: {
      vi: 'Lens áp tròng tông màu tự nhiên, thiết kế tôn đôi mắt và ôm vừa vặn trong từng khoảnh khắc của bạn.',
      en: 'Natural-toned contact lenses, made to flatter your eyes and fit every moment of your day.',
    },
    image: `${P}/featured-key-visual.jpg`,
    lensImage: `${P}/lens-clear.png`,
    specs: [
      { label: { vi: 'Đường kính', en: 'Diameter' }, value: '14.2mm' },
      { label: { vi: 'Độ ẩm', en: 'Water content' }, value: '55%' },
      { label: { vi: 'Base curve', en: 'Base curve' }, value: '8.6mm' },
    ],
  },
  {
    productId: 'p-mystic-daily',
    eyebrow: { vi: 'Sản phẩm mới', en: 'New in' },
    text: {
      vi: 'Tím khói ánh nhũ cho những buổi tối nổi bật, đeo một lần rồi bỏ.',
      en: 'Smoky violet with a shimmer for standout evenings, worn once and thrown away.',
    },
    image: `${P}/featured-key-visual.jpg`,
    lensImage: `${P}/lens-8.png`,
    specs: [
      { label: { vi: 'Đường kính', en: 'Diameter' }, value: '14.2mm' },
      { label: { vi: 'Độ ẩm', en: 'Water content' }, value: '50%' },
      { label: { vi: 'Base curve', en: 'Base curve' }, value: '8.6mm' },
    ],
  },
];

const tag = (vi: string, en: string, color?: { text: string; background: string }) => ({ label: { vi, en }, color });
/** The brown tag's text and fill as `1094:5897` draws them on desktop (the frame's "Màu nâu"). */
export const brownTag = { text: '#6a5115', background: '#e8dfcd' };

/** Each clip is a few seconds of its own poster, a stand-in until Vivimoon's videos arrive (Figma `1094:5897`). */
export const tvItems: (Omit<TvItem, 'product'> & { productId: string })[] = [
  { id: 'hazel', productId: 'p-hazel-monthly', video: '/videos/tv-1.webm', poster: `${P}/tv-1.jpg`, tags: [tag('1 tháng', '1 month'), tag('Màu nâu', 'Brown', brownTag)] },
  { id: 'mystic', productId: 'p-mystic-daily', video: '/videos/tv-2.webm', poster: `${P}/tv-2.jpg`, tags: [tag('1 ngày', '1 day'), tag('Màu tím', 'Violet')] },
  { id: 'aqua', productId: 'p-aqua-daily', video: '/videos/tv-3.webm', poster: `${P}/tv-3.jpg`, tags: [tag('1 ngày', '1 day'), tag('Trong suốt', 'Clear')] },
  { id: 'torica', productId: 'p-torica-biweekly', video: '/videos/tv-4.webm', poster: `${P}/tv-4.jpg`, tags: [tag('6 tháng', '6 months'), tag('Trong suốt', 'Clear')] },
  // Eight clips, four in view: the desktop frame draws five dots under the row.
  { id: 'onyx', productId: 'p-onyx-monthly', video: '/videos/tv-1.webm', poster: `${P}/tv-1.jpg`, tags: [tag('1 tháng', '1 month'), tag('Màu đen', 'Black')] },
  { id: 'breeze', productId: 'p-breeze-daily', video: '/videos/tv-2.webm', poster: `${P}/tv-2.jpg`, tags: [tag('1 ngày', '1 day'), tag('Trong suốt', 'Clear')] },
  { id: 'ocean', productId: 'p-ocean-biweekly', video: '/videos/tv-3.webm', poster: `${P}/tv-3.jpg`, tags: [tag('3 tháng', '3 months'), tag('Trong suốt', 'Clear')] },
  { id: 'focalpro', productId: 'p-focalpro-monthly', video: '/videos/tv-4.webm', poster: `${P}/tv-4.jpg`, tags: [tag('1 tháng', '1 month'), tag('Trong suốt', 'Clear')] },
];

export const returnsBanner: Picture = {
  src: `${P}/returns-banner.jpg`,
  alt: {
    vi: 'Không thích đổi luôn, không êm hoàn tiền: đổi trả 15 ngày với lens 1 ngày và 1 tháng, 30 ngày với lens 3 tháng và 6 tháng.',
    en: 'Exchange it if you do not like it, a refund if it is not comfortable: 15-day returns on 1-day and 1-month lenses, 30 days on 3-month and 6-month lenses.',
  },
};
