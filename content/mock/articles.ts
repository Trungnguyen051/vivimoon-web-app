import type { Article } from '@/lib/api/schemas/editorial';

/**
 * PROVISIONAL — the titles are the design's; the bodies are written to be plausible
 * rather than supplied by Vivimoon, and the imagery is shared with the homepage's
 * occasion tiles until editorial photography exists, except the three Articles the
 * Search results frames draw (`1336:33257`, `1336:33642`), which carry those frames'
 * pictures and dates. Replacing any of it is a data edit in this one file.
 *
 * Twelve entries: the Lead Article the Knowledge list's frames draw (`1088:1459`, `1141:12558`) and eleven for the list,
 * so a phone's six rows leave some to show. The Reading Themes are spread: `natural` and `comfort` have three Articles
 * each, `makeup` and `beginner` two, `occasion` and `care` one, so an Article with none related shows too.
 * The first Article's body has all three kinds of block, as frame `1091:1480` draws one.
 *
 * Reading Time is not a field here on purpose: it is counted off the body
 * (`lib/editorial/reading-time.ts`) so it cannot drift from the text it describes.
 */
export const articles: Article[] = [
  {
    slug: 'savage-gray-hay-slayed-gray',
    image: '/images/articles/choosing-gray-lenses.jpg',
    publishedAt: '2026-11-18',
    author: 'Vivimoon',
    readingTheme: 'natural',
    title: {
      vi: 'Savage Gray hay Slayed Gray: chọn lens xám nào cho mắt Á?',
      en: 'Savage Gray or Slayed Gray: which gray lens suits Asian eyes?',
    },
    excerpt: {
      vi: 'Cùng là lens xám, nhưng một mẫu hợp mắt nâu đậm và một mẫu hợp người thích màu lên rõ.',
      en: 'Both are gray, but one flatters dark brown eyes and the other is for those who want the color to show.',
    },
    body: {
      vi: [
        { id: 'opening', kind: 'paragraph', text: 'Mắt Á thường có tròng nâu đậm, nên một mẫu lens xám có lên màu hay không phụ thuộc vào độ phủ của lớp màu nhiều hơn là vào tên gọi của nó.' },
        { id: 'difference', kind: 'subheading', text: 'Savage Gray và Slayed Gray khác nhau ở đâu?' },
        { id: 'savage-gray', kind: 'paragraph', text: 'Savage Gray có viền mềm và chuyển màu dần vào trong, nên hợp với người muốn đôi mắt sáng hơn mà vẫn giống mắt thật.' },
        { id: 'savage-gray-picture', kind: 'picture', src: '/images/makeup-natural.jpg', alt: 'Gương mặt trang điểm nhẹ, đeo lens có viền mềm' },
        { id: 'slayed-gray', kind: 'paragraph', text: 'Slayed Gray có viền rõ và màu xám lạnh hơn. Mẫu này lên hình đẹp dưới ánh đèn, và hợp với lớp trang điểm có đường kẻ mắt.' },
        { id: 'slayed-gray-picture', kind: 'picture', src: '/images/makeup-smoky.jpg', alt: 'Gương mặt kẻ mắt đậm, đeo lens màu' },
        { id: 'closing', kind: 'paragraph', text: 'Nếu còn phân vân, hãy bắt đầu với Savage Gray để đi học, đi làm, rồi chọn Slayed Gray cho những dịp cần nổi bật.' },
      ],
      en: [
        { id: 'opening', kind: 'paragraph', text: 'Asian eyes usually have a dark brown iris, so whether a gray lens shows its color depends on how much the tint covers far more than on its name.' },
        { id: 'difference', kind: 'subheading', text: 'How do Savage Gray and Slayed Gray differ?' },
        { id: 'savage-gray', kind: 'paragraph', text: 'Savage Gray has a soft ring that fades inward, so it suits anyone who wants brighter eyes that still look like their own.' },
        { id: 'savage-gray-picture', kind: 'picture', src: '/images/makeup-natural.jpg', alt: 'A lightly made-up face wearing lenses with a soft ring' },
        { id: 'slayed-gray', kind: 'paragraph', text: 'Slayed Gray has a clear ring and a cooler gray. It photographs well under lights and pairs with makeup that has eyeliner.' },
        { id: 'slayed-gray-picture', kind: 'picture', src: '/images/makeup-smoky.jpg', alt: 'A face with strong eyeliner wearing colored lenses' },
        { id: 'closing', kind: 'paragraph', text: 'If you cannot decide, start with Savage Gray for school and work, then pick Slayed Gray for the days you want to stand out.' },
      ],
    },
  },
  {
    slug: 'makeup-hop-lens-gray-tong-lanh',
    image: '/images/articles/lens-and-makeup.jpg',
    publishedAt: '2026-11-02',
    author: 'Vivimoon',
    readingTheme: 'makeup',
    title: {
      vi: '3 cách makeup hợp lens Gray tông lạnh',
      en: '3 makeup looks that go with cool gray lenses',
    },
    excerpt: {
      vi: 'Má hồng mận, mắt nhũ bạc hoặc môi trong: ba lớp trang điểm giữ được tông lạnh của lens xám.',
      en: 'Plum blush, silver shimmer or a sheer lip: three looks that keep a gray lens reading cool.',
    },
    body: {
      vi: [
        { id: 'opening', kind: 'paragraph', text: 'Cách đầu tiên là má hồng mận và môi cùng tông. Màu đỏ pha tím làm lens xám trông trong hơn, còn cam đào sẽ kéo cả khuôn mặt về tông ấm.' },
        { id: 'detail', kind: 'paragraph', text: 'Cách thứ hai là nhũ bạc ở giữa mí mắt. Chỉ cần một lớp mỏng, ánh bạc sẽ bắt sáng cùng màu lens mà không cần kẻ mắt đậm.' },
        { id: 'closing', kind: 'paragraph', text: 'Cách thứ ba là để mặt gần như mộc: da mỏng, môi trong, mi chải cong. Khi đó lens là điểm nhấn duy nhất, hợp với những ngày đi học hoặc đi làm.' },
      ],
      en: [
        { id: 'opening', kind: 'paragraph', text: 'The first is a plum blush with a lip in the same tone. A red with some violet in it makes a gray lens look clearer, while peach pulls the whole face warm.' },
        { id: 'detail', kind: 'paragraph', text: 'The second is silver shimmer in the middle of the lid. One thin layer catches the light along with the lens, with no heavy liner needed.' },
        { id: 'closing', kind: 'paragraph', text: 'The third is an almost bare face: light skin, a sheer lip, curled lashes. The lens is then the only accent, which suits a day at school or at work.' },
      ],
    },
  },
  {
    slug: 'mau-lens-hop-tong-da-vang',
    image: '/images/moment-grad.jpg',
    publishedAt: '2026-09-28',
    author: 'Vivimoon',
    readingTheme: 'natural',
    title: {
      vi: '5 màu lens phù hợp nhất với tông da vàng Việt Nam 2025',
      en: 'The 5 lens colours that suit warm Vietnamese skin tones best in 2025',
    },
    excerpt: {
      vi: 'Nâu mật ong, nâu khói, xám tro — và hai màu ít ai nghĩ tới nhưng lên mắt rất hợp với da vàng.',
      en: 'Honey brown, smoky brown, ash grey — and two colours few people try that flatter warm skin.',
    },
    body: {
      vi: [
        { id: 'opening', kind: 'paragraph', text: 'Tông da vàng là tông da phổ biến nhất ở Việt Nam, và nó quyết định màu lens nào trông tự nhiên trên mắt bạn.' },
        { id: 'detail', kind: 'paragraph', text: 'Nâu mật ong và nâu khói là lựa chọn an toàn nhất: chúng làm sáng mắt mà không tạo ra viền màu rõ rệt.' },
        { id: 'closing', kind: 'paragraph', text: 'Nếu muốn thử màu lạ, xám tro và tím khói vẫn giữ được vẻ tự nhiên trên nền da vàng, miễn là đường kính màu không quá lớn.' },
      ],
      en: [
        { id: 'opening', kind: 'paragraph', text: 'Warm skin is the most common tone in Vietnam, and it decides which lens colours read as natural on you.' },
        { id: 'detail', kind: 'paragraph', text: 'Honey brown and smoky brown are the safest picks: they brighten the eye without leaving an obvious coloured ring.' },
        { id: 'closing', kind: 'paragraph', text: 'For something less expected, ash grey and smoky violet still look natural against warm skin, as long as the graphic diameter stays moderate.' },
      ],
    },
  },
  {
    slug: 'cach-deo-lens-lan-dau',
    image: '/images/makeup-natural.jpg',
    publishedAt: '2026-09-20',
    author: 'Vivimoon',
    readingTheme: 'beginner',
    title: {
      vi: 'Cách đeo lens lần đầu không bị cộm',
      en: 'Putting a lens in for the first time without the gritty feeling',
    },
    excerpt: {
      vi: 'Cảm giác cộm lần đầu gần như luôn đến từ ba thứ: lens lật ngược, tay chưa khô, hoặc mắt chưa đủ ẩm.',
      en: 'That gritty first-time feeling almost always comes from three things: an inside-out lens, damp hands, or a dry eye.',
    },
    body: {
      vi: [
        { id: 'opening', kind: 'paragraph', text: 'Trước khi đặt lens lên mắt, hãy kiểm tra xem lens có bị lật ngược không: đặt lens lên đầu ngón tay, mép lens phải cong đều thành hình chữ U, không loe ra ngoài.' },
        { id: 'detail', kind: 'paragraph', text: 'Tay phải khô hoàn toàn. Một giọt nước còn lại trên đầu ngón tay sẽ giữ lens dính vào tay thay vì vào mắt, và càng thử lại nhiều lần thì mắt càng khô.' },
        { id: 'closing', kind: 'paragraph', text: 'Nếu vẫn thấy cộm sau khi đeo, nhỏ một giọt nước mắt nhân tạo và chớp vài lần thay vì dụi — phần lớn cảm giác cộm biến mất trong vòng một phút.' },
      ],
      en: [
        { id: 'opening', kind: 'paragraph', text: 'Before the lens goes anywhere near your eye, check it is not inside out: sitting on a fingertip, the rim should curve into an even U rather than flaring outward.' },
        { id: 'detail', kind: 'paragraph', text: 'Your hands must be fully dry. A drop of water left on a fingertip keeps the lens stuck to you instead of to your eye, and every retry dries the eye further.' },
        { id: 'closing', kind: 'paragraph', text: 'If it still feels gritty once it is in, add a drop of artificial tears and blink a few times rather than rubbing — most of that feeling clears within a minute.' },
      ],
    },
  },
  {
    slug: 'mat-nhay-cam-deo-lens-mau',
    image: '/images/articles/lens-and-makeup.jpg',
    publishedAt: '2026-09-20',
    author: 'Vivimoon',
    readingTheme: 'comfort',
    title: {
      vi: 'Mắt nhạy cảm có đeo lens màu được không?',
      en: 'Can sensitive eyes wear colored lenses?',
    },
    excerpt: {
      vi: 'Được, nếu bạn chọn đúng chất liệu, đeo ngắn giờ và biết khi nào nên tháo ra.',
      en: 'Yes, if you pick the right material, keep the hours short and know when to take them out.',
    },
    body: {
      vi: [
        { id: 'opening', kind: 'paragraph', text: 'Mắt nhạy cảm vẫn có thể đeo lens màu, nhưng nên bắt đầu với loại dùng một ngày: mỗi lần đeo là một cặp mới, không có cặn bám lại từ hôm trước.' },
        { id: 'detail', kind: 'paragraph', text: 'Hãy chọn chất liệu cho nhiều oxy đi qua và có độ ẩm phù hợp, rồi đeo thử khoảng hai tiếng trong tuần đầu trước khi tăng dần.' },
        { id: 'closing', kind: 'paragraph', text: 'Nếu mắt đỏ, cay hoặc chảy nước mắt, hãy tháo lens ngay và để mắt nghỉ. Khi các dấu hiệu này không hết trong một ngày, bạn nên đi khám mắt.' },
      ],
      en: [
        { id: 'opening', kind: 'paragraph', text: 'Sensitive eyes can still wear colored lenses, but start with a daily pair: each wear is a fresh one, with no deposits left over from the day before.' },
        { id: 'detail', kind: 'paragraph', text: 'Choose a material that lets plenty of oxygen through and holds the right amount of moisture, then wear it for about two hours in the first week before building up.' },
        { id: 'closing', kind: 'paragraph', text: 'If your eyes turn red, sting or water, take the lenses out at once and let them rest. If that does not clear within a day, see an eye doctor.' },
      ],
    },
  },
  {
    slug: 'lens-khoa-am-hay-lens-cho-mat-tho',
    image: '/images/articles/moisture-or-breathable.jpg',
    publishedAt: '2026-09-20',
    author: 'Vivimoon',
    readingTheme: 'beginner',
    title: {
      vi: 'Lens khoá ẩm hay lens cho mắt thở: người mới nên chọn dòng nào?',
      en: 'Moisture-lock or breathable lenses: which should a beginner choose?',
    },
    excerpt: {
      vi: 'Vì sao độ ẩm và chất liệu quan trọng ngang màu sắc khi chọn lens lần đầu.',
      en: 'Why moisture and material matter as much as colour when you choose your first lens.',
    },
    body: {
      vi: [
        { id: 'opening', kind: 'paragraph', text: 'Lens khoá ẩm giữ nước trong lens lâu hơn, nên mắt đỡ khô khi ngồi máy lạnh. Lens cho mắt thở cho nhiều oxy đi qua hơn, hợp với ngày đeo dài.' },
        { id: 'detail', kind: 'paragraph', text: 'Người mới thường chỉ đeo vài tiếng mỗi ngày, nên lens khoá ẩm là lựa chọn dễ làm quen.' },
        { id: 'closing', kind: 'paragraph', text: 'Nếu bạn đeo từ sáng đến tối, hãy chọn lens cho mắt thở, rồi mới chọn màu.' },
      ],
      en: [
        { id: 'opening', kind: 'paragraph', text: 'Moisture-lock lenses hold water for longer, so your eyes stay less dry in air conditioning. Breathable lenses let more oxygen through, which suits a long day.' },
        { id: 'detail', kind: 'paragraph', text: 'Beginners usually wear lenses for a few hours a day, so a moisture-lock lens is an easy one to get used to.' },
        { id: 'closing', kind: 'paragraph', text: 'If you wear them from morning to night, choose a breathable lens first and its colour second.' },
      ],
    },
  },
  {
    slug: 'silicone-hydrogel-vs-lens-thuong',
    image: '/images/moment-wedding.jpg',
    publishedAt: '2026-09-14',
    author: 'Vivimoon',
    readingTheme: 'comfort',
    title: {
      vi: 'Silicone Hydrogel vs lens thường: Bác sĩ nhãn khoa nói gì?',
      en: 'Silicone Hydrogel vs ordinary lenses: what eye doctors say',
    },
    excerpt: {
      vi: 'Khác biệt nằm ở lượng oxy đi qua lens — và nó quan trọng nhất với người đeo trên 8 tiếng mỗi ngày.',
      en: 'The difference is how much oxygen reaches the eye — and it matters most past eight hours of wear.',
    },
    body: {
      vi: [
        { id: 'opening', kind: 'paragraph', text: 'Silicone Hydrogel cho oxy đi qua nhiều hơn đáng kể so với hydrogel thường, nên mắt ít bị đỏ và khô vào cuối ngày.' },
        { id: 'detail', kind: 'paragraph', text: 'Với người đeo dưới 4 tiếng, khác biệt này gần như không cảm nhận được; lens hydrogel thường vẫn thoải mái và rẻ hơn.' },
        { id: 'closing', kind: 'paragraph', text: 'Bác sĩ nhãn khoa thường khuyên chuyển sang Silicone Hydrogel khi bạn đeo trên 8 tiếng mỗi ngày hoặc làm việc nhiều với màn hình.' },
      ],
      en: [
        { id: 'opening', kind: 'paragraph', text: 'Silicone Hydrogel passes considerably more oxygen than ordinary hydrogel, so eyes are less red and dry by the end of the day.' },
        { id: 'detail', kind: 'paragraph', text: 'Under about four hours of wear the difference is hard to feel, and ordinary hydrogel stays comfortable and cheaper.' },
        { id: 'closing', kind: 'paragraph', text: 'Eye doctors generally suggest switching once you wear lenses more than eight hours a day, or spend long stretches on a screen.' },
      ],
    },
  },
  {
    slug: 'dia-va-gdia-la-gi',
    image: '/images/cat-colored.jpg',
    publishedAt: '2026-09-06',
    author: 'Vivimoon',
    readingTheme: 'natural',
    title: {
      vi: 'DIA và GDIA là gì? Chọn sao cho mắt tự nhiên',
      en: 'What DIA and GDIA mean, and how to pick for a natural look',
    },
    excerpt: {
      vi: 'DIA là đường kính cả chiếc lens, GDIA là đường kính phần có màu — và chỉ một trong hai quyết định mắt bạn trông to tới đâu.',
      en: 'DIA is the whole lens; GDIA is only the coloured part — and just one of the two decides how large your eyes look.',
    },
    body: {
      vi: [
        { id: 'opening', kind: 'paragraph', text: 'DIA là đường kính toàn bộ chiếc lens, thường 14.0–14.5mm, và chủ yếu ảnh hưởng tới độ vừa vặn chứ không phải thẩm mỹ.' },
        { id: 'detail', kind: 'paragraph', text: 'GDIA là đường kính của vòng màu in trên lens. Đây mới là con số quyết định mắt trông to thêm bao nhiêu.' },
        { id: 'closing', kind: 'paragraph', text: 'Với look tự nhiên, GDIA khoảng 13.0–13.6mm là vừa: lớn hơn mống mắt thật một chút, đủ để mắt sáng lên mà không lộ viền tròn rõ rệt khi nhìn gần.' },
      ],
      en: [
        { id: 'opening', kind: 'paragraph', text: 'DIA is the diameter of the whole lens, usually 14.0–14.5mm, and it mostly governs fit rather than how the lens looks.' },
        { id: 'detail', kind: 'paragraph', text: 'GDIA is the diameter of the printed coloured ring. That is the number that decides how much larger your eyes appear.' },
        { id: 'closing', kind: 'paragraph', text: 'For a natural look, a GDIA around 13.0–13.6mm sits right: a little wider than your own iris, enough to brighten the eye without an obvious ring up close.' },
      ],
    },
  },
  {
    slug: 've-sinh-va-bao-quan-lens',
    image: '/images/moment-party.jpg',
    publishedAt: '2026-08-30',
    author: 'Vivimoon',
    readingTheme: 'care',
    title: {
      vi: 'Cách vệ sinh và bảo quản lens đúng cách để dùng bền hơn',
      en: 'Cleaning and storing lenses properly so they last',
    },
    excerpt: {
      vi: 'Phần lớn lens hỏng sớm không phải vì chất lượng, mà vì khay đựng và dung dịch bị dùng sai.',
      en: 'Most lenses fail early not because of quality, but because the case and solution are used wrongly.',
    },
    body: {
      vi: [
        { id: 'opening', kind: 'paragraph', text: 'Luôn rửa tay và lau khô trước khi chạm vào lens — đây là bước bị bỏ qua nhiều nhất.' },
        { id: 'detail', kind: 'paragraph', text: 'Không dùng lại dung dịch cũ trong khay. Đổ hết, rửa khay bằng dung dịch mới và để khô úp mỗi lần dùng xong.' },
        { id: 'closing', kind: 'paragraph', text: 'Thay khay đựng ít nhất ba tháng một lần, kể cả khi khay trông còn sạch.' },
      ],
      en: [
        { id: 'opening', kind: 'paragraph', text: 'Always wash and dry your hands before touching a lens — the step most often skipped.' },
        { id: 'detail', kind: 'paragraph', text: 'Never top up old solution in the case. Empty it, rinse with fresh solution, and leave it to dry face down after each use.' },
        { id: 'closing', kind: 'paragraph', text: 'Replace the case at least every three months, even when it still looks clean.' },
      ],
    },
  },
  {
    slug: 'lens-cho-ngay-ky-yeu',
    image: '/images/makeup-pink.jpg',
    publishedAt: '2026-08-18',
    author: 'Vivimoon',
    readingTheme: 'occasion',
    title: {
      vi: 'Lens cho ngày kỷ yếu: màu nào lên hình đẹp?',
      en: 'Lenses for yearbook day: which colours photograph well',
    },
    excerpt: {
      vi: 'Máy ảnh và đèn flash làm màu lens nhạt đi khoảng một tông, nên màu lên hình đẹp thường đậm hơn màu bạn chọn khi soi gương.',
      en: 'Cameras and flash wash a lens out by roughly a tone, so the colour that photographs well is darker than the one you pick in the mirror.',
    },
    body: {
      vi: [
        { id: 'opening', kind: 'paragraph', text: 'Dưới ánh đèn studio, lens nâu nhạt thường chụp ra gần như màu mắt thật. Nếu muốn thấy rõ màu trong ảnh, chọn đậm hơn một tông so với lúc thử trước gương.' },
        { id: 'detail', kind: 'paragraph', text: 'Viền lens đậm lên hình rất rõ và dễ bị lộ ở ảnh cận. Với ảnh kỷ yếu chụp nhóm thì không sao, nhưng ảnh chân dung nên chọn viền mảnh.' },
        { id: 'closing', kind: 'paragraph', text: 'Đeo thử trước ngày chụp ít nhất một lần, cả buổi, để chắc rằng mắt chịu được nhiều giờ dưới đèn nóng mà không đỏ.' },
      ],
      en: [
        { id: 'opening', kind: 'paragraph', text: 'Under studio lighting a pale brown often photographs as your own eye colour. To see the colour in the picture, go a tone darker than what looked right in the mirror.' },
        { id: 'detail', kind: 'paragraph', text: 'A dark limbal ring reads strongly on camera and can look heavy in close-ups. Fine for group yearbook shots, worth going thinner for portraits.' },
        { id: 'closing', kind: 'paragraph', text: 'Wear them for a full day at least once before the shoot, so you know your eyes stay comfortable through hours under hot lights.' },
      ],
    },
  },
  {
    slug: 'makeup-look-han-quoc',
    image: '/images/makeup-smoky.jpg',
    publishedAt: '2026-08-08',
    author: 'Vivimoon',
    readingTheme: 'makeup',
    title: {
      vi: 'Makeup look Hàn Quốc: chọn lens đi cùng lớp trang điểm',
      en: 'Korean makeup looks: choosing the lens that goes with the face',
    },
    excerpt: {
      vi: 'Lớp makeup càng trong trẻo thì lens càng nên nhạt — và ngược lại, mắt khói cần một màu đủ đậm để không bị lớp eyeliner nuốt mất.',
      en: 'The softer the makeup, the paler the lens should be — and a smoky eye needs enough depth not to be swallowed by the liner.',
    },
    body: {
      vi: [
        { id: 'opening', kind: 'paragraph', text: 'Với look trong trẻo kiểu Hàn — má hồng nhẹ, môi tint, mắt gần như không kẻ — lens nâu sáng hoặc xám nhạt giữ được vẻ tự nhiên mà vẫn làm mắt long lanh.' },
        { id: 'detail', kind: 'paragraph', text: 'Mắt khói và eyeliner đậm kéo toàn bộ sự chú ý về đường viền mi. Lens màu nhạt sẽ biến mất trong lớp makeup đó; nâu đậm hoặc đen tự nhiên giữ được chiều sâu.' },
        { id: 'closing', kind: 'paragraph', text: 'Nguyên tắc chung: đừng để lens và lớp makeup cùng tranh phần nổi bật. Chọn một thứ làm trung tâm, thứ còn lại lùi lại một bước.' },
      ],
      en: [
        { id: 'opening', kind: 'paragraph', text: 'For the clean Korean look — soft blush, tinted lips, barely any liner — a light brown or pale grey keeps things natural while still catching the light.' },
        { id: 'detail', kind: 'paragraph', text: 'A smoky eye with heavy liner pulls all the attention to the lash line. A pale lens simply disappears into it; a deep brown or natural black keeps its depth.' },
        { id: 'closing', kind: 'paragraph', text: 'The general rule: do not let the lens and the makeup compete. Pick one to lead and let the other step back.' },
      ],
    },
  },
  {
    slug: 'deo-lens-bao-lau-la-du',
    image: '/images/cat-daily.jpg',
    publishedAt: '2026-07-26',
    author: 'Vivimoon',
    readingTheme: 'comfort',
    title: {
      vi: 'Đeo lens bao lâu là đủ?',
      en: 'How many hours of lens wear is enough?',
    },
    excerpt: {
      vi: 'Không có một con số đúng cho tất cả, nhưng có vài dấu hiệu rất rõ cho biết hôm nay bạn đã đeo quá lâu.',
      en: 'There is no single right number, but there are clear signs that today you have worn them too long.',
    },
    body: {
      vi: [
        { id: 'opening', kind: 'paragraph', text: 'Phần lớn người đeo thoải mái trong 6–8 tiếng. Con số này phụ thuộc vào độ ẩm của lens, môi trường máy lạnh và thời gian nhìn màn hình nhiều hơn là vào thương hiệu.' },
        { id: 'detail', kind: 'paragraph', text: 'Dấu hiệu nên tháo ra: mắt bắt đầu cay, nhìn hơi mờ rồi rõ lại sau khi chớp, hoặc bạn thấy mình chớp mắt nhiều hơn bình thường.' },
        { id: 'closing', kind: 'paragraph', text: 'Đeo lens khi ngủ — kể cả một giấc ngắn — là thói quen rủi ro nhất trong danh sách này, vì giác mạc gần như không nhận được oxy khi mắt nhắm.' },
      ],
      en: [
        { id: 'opening', kind: 'paragraph', text: 'Most people are comfortable for six to eight hours. That number follows how moist the lens is, how dry the air runs and how long you stare at a screen, far more than it follows the brand.' },
        { id: 'detail', kind: 'paragraph', text: 'Signs to take them out: a stinging feeling, vision that blurs and clears again when you blink, or noticing that you are blinking more than usual.' },
        { id: 'closing', kind: 'paragraph', text: 'Sleeping in lenses — even a short nap — is the riskiest habit on this list, because a closed eye delivers almost no oxygen to the cornea.' },
      ],
    },
  },
];
