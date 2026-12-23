import type { About } from '@/lib/api/schemas/editorial';

/**
 * PROVISIONAL, until Vivimoon sends its 14 pictures: a flat block in the kit's Neutral/05, the grey the mobile frame draws
 * (`1358:28218`). Each use names the picture Vivimoon owes (the list is on #321).
 */
const STAND_IN = '/images/about/stand-in.png';

/**
 * The About page as the frames draw it (`1275:57076`, `1358:28168`), its Vietnamese the mobile frame's. PROVISIONAL, until
 * Vivimoon writes the final text. The English is our own translation (spec #520, Departs from Figma row 10).
 */
export const about: About = {
  opening: {
    title: [
      { vi: 'Sinh ra tại Hàn Quốc', en: 'Born in Korea' },
      { vi: 'Được yêu tại Việt Nam', en: 'Loved in Vietnam' },
    ],
    text: {
      vi: 'Vivimoon tin rằng lens không chỉ là thiết bị y tế — đó là phụ kiện thời trang, là biểu đạt cá tính. Chúng tôi mang công nghệ Silicone Hydrogel Hàn Quốc đến với phụ nữ Việt, kết hợp giữa vẻ đẹp và sức khỏe đôi mắt',
      en: 'Vivimoon believes a lens is not just a medical device — it is a fashion accessory, a way to express who you are. We bring Korean Silicone Hydrogel technology to Vietnamese women, pairing beauty with eye health',
    },
    // Owed: the strip's four pictures, wide on desktop (480 by 240) and tall on a phone (260 by 280). The phone's frame draws
    // three; every picture is shown (Departs from Figma row 7).
    pictures: [
      { id: 'opening-1', src: STAND_IN },
      { id: 'opening-2', src: STAND_IN },
      { id: 'opening-3', src: STAND_IN },
      { id: 'opening-4', src: STAND_IN },
    ],
  },
  figures: [
    { id: 'stores', value: { vi: '30', en: '30' }, caption: { vi: 'Cửa hàng trên toàn quốc', en: 'Stores nationwide' } },
    {
      id: 'advisors',
      value: { vi: '50k', en: '50k' },
      caption: { vi: 'Đội ngũ chuyên viên tư vấn lens phù hợp với mắt bạn', en: 'Advisors who help you find the lens that suits your eyes' },
    },
    {
      id: 'years',
      value: { vi: '12 năm', en: '12 years' },
      caption: { vi: 'Phát triển & đồng hành cùng người tiêu dùng Việt Nam', en: 'Growing alongside shoppers in Vietnam' },
    },
  ],
  story: {
    title: { vi: 'Từ cảm hứng về những đôi mắt biết kể chuyện', en: 'Inspired by eyes that tell a story' },
    paragraphs: {
      vi: [
        'Ở Hàn Quốc, làm đẹp không đơn thuần là thay đổi diện mạo. Đó là cách mỗi người khám phá một phiên bản khác của chính mình.',
        'Vivimoon bắt đầu từ chính niềm cảm hứng ấy — tạo nên những chiếc lens có thể đồng hành cùng từng khoảnh khắc: một ngày nhẹ nhàng, một buổi hẹn hò, một lớp makeup mới hay đơn giản là ngày bạn muốn mình trông thật đặc biệt',
      ],
      en: [
        'In Korea, beauty is not simply about changing how you look. It is how each person discovers another version of themselves.',
        'Vivimoon began with that very inspiration — making lenses that can go with you through every moment: an easy day, a date, a new makeup look, or simply a day when you want to look truly special',
      ],
    },
    // Owed: the grid's six square pictures.
    pictures: [
      { id: 'story-1', src: STAND_IN },
      { id: 'story-2', src: STAND_IN },
      { id: 'story-3', src: STAND_IN },
      { id: 'story-4', src: STAND_IN },
      { id: 'story-5', src: STAND_IN },
      { id: 'story-6', src: STAND_IN },
    ],
  },
  philosophy: {
    title: { vi: 'Triết lý thương hiệu', en: 'Our philosophy' },
    cards: [
      {
        id: 'natural',
        title: { vi: 'Tự nhiên để là chính mình', en: 'Natural, so you can be yourself' },
        text: {
          vi: 'Những gam màu hài hòa, hiệu ứng vừa đủ để đôi mắt có chiều sâu mà không đánh mất nét riêng',
          en: 'Harmonious colors and just enough effect to give your eyes depth without losing what makes them yours',
        },
        // Owed: the picture behind "Tự nhiên để là chính mình".
        picture: { id: 'philosophy-natural', src: STAND_IN },
      },
      {
        id: 'diverse',
        title: { vi: 'Đa dạng để khám phá', en: 'Variety to explore' },
        text: {
          vi: 'Từ những màu lens trong trẻo đến những sắc thái cá tính, mỗi lựa chọn mở ra một mood khác nhau',
          en: 'From clear, fresh lens colors to shades full of character, each choice opens up a different mood',
        },
        // Owed: the picture behind "Đa dạng để khám phá".
        picture: { id: 'philosophy-diverse', src: STAND_IN },
      },
      {
        id: 'refined',
        title: { vi: 'Tinh tế trong từng chi tiết', en: 'Refined in every detail' },
        text: {
          vi: 'Thiết kế được chăm chút để vẻ đẹp của đôi mắt luôn là điểm nhấn, không phải sự thay thế',
          en: 'Designed with care so the beauty of your eyes is always the highlight, never replaced',
        },
        // Owed: the picture behind "Tinh tế trong từng chi tiết".
        picture: { id: 'philosophy-refined', src: STAND_IN },
      },
    ],
  },
  beliefs: {
    title: { vi: 'Những điều Vivimoon tin', en: 'What Vivimoon believes' },
    // Owed: the picture beside the beliefs, tall on desktop (541 by 640) and wide on a phone (343 by 240).
    picture: { id: 'beliefs', src: STAND_IN },
    items: [
      {
        id: 'be-yourself',
        title: { vi: 'Be yourself', en: 'Be yourself' },
        text: { vi: 'Đẹp nhất khi bạn được là chính mình', en: 'You are most beautiful when you are yourself' },
      },
      {
        id: 'explore-your-beauty',
        title: { vi: 'Explore your beauty', en: 'Explore your beauty' },
        text: { vi: 'Không ngừng thử nghiệm những phiên bản mới', en: 'Never stop trying new versions of you' },
      },
      {
        id: 'find-your-mood',
        title: { vi: 'Find your mood', en: 'Find your mood' },
        text: { vi: 'Mỗi ngày một cảm xúc, mỗi ánh nhìn một câu chuyện', en: 'Every day a feeling, every glance a story' },
      },
      {
        id: 'feel-confident',
        title: { vi: 'Feel confident', en: 'Feel confident' },
        text: {
          vi: 'Một ánh nhìn tự tin có thể thay đổi cả cách bạn bước vào thế giới',
          en: 'One confident glance can change the way you step into the world',
        },
      },
    ],
  },
};
