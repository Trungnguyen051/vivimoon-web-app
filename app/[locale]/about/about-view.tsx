import Image from 'next/image';
import { PageContainer } from '@/components/layout/page-container';
import type { About } from '@/lib/api/schemas/editorial';
import type { Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { cn } from '@/lib/utils/cn';
import { PictureStrip } from './picture-strip';

type SectionProps<Part extends keyof About> = { content: About[Part]; locale: Locale };

/** One picture filling its shape from the centre, whatever its own shape is (spec #520, Departs from Figma row 9). */
function Picture({ picture, locale, sizes, eager, className }: {
  picture: About['beliefs']['picture'];
  locale: Locale;
  sizes: string;
  eager?: boolean;
  className: string;
}) {
  return (
    <div className={cn('relative shrink-0', className)}>
      <Image src={picture.src} alt={picture.alt?.[locale] ?? ''} fill sizes={sizes} loading={eager ? 'eager' : undefined} className="object-cover" />
    </div>
  );
}

/** `1275:57091`, phone `1358:28214`. */
function Opening({ content: { title: [first, second], text, pictures }, locale }: SectionProps<'opening'>) {
  return (
    // No room under the phone's strip: the frame draws the dark band straight under it.
    <PageContainer className="flex flex-col gap-6 pb-0 md:pt-10 md:pb-0 lg:gap-10 lg:py-20">
      <div className="flex flex-col items-center gap-4 text-center lg:gap-10">
        <h1 className="text-title-28 text-neutral-1 lg:text-title-48">
          <span className="block">{first[locale]}</span>
          <span className="block">{second[locale]}</span>
        </h1>
        <p className="max-w-223 text-body-14 text-neutral-2 lg:text-body-18">{text[locale]}</p>
      </div>
      <PictureStrip label={getDictionary(locale).about.pictures}>
        {/* 560px on a phone: a picture twice as wide as tall, as desktop draws them, is that wide when it fills 280px of height. */}
        {pictures.map((picture) => (
          <Picture key={picture.id} picture={picture} locale={locale} eager sizes="(min-width: 1024px) 480px, 560px" className="h-70 w-65 snap-start lg:h-60 lg:w-120" />
        ))}
      </PictureStrip>
    </PageContainer>
  );
}

/** `1275:57099`, phone `1358:28221`. */
function Figures({ content, locale }: SectionProps<'figures'>) {
  return (
    <PageContainer className="bg-neutral-1 md:py-10">
      <ul className="flex flex-col gap-7 text-center lg:flex-row lg:gap-10">
        {content.map(({ id, value, caption }) => (
          <li key={id} className="flex flex-col gap-1 lg:min-w-0 lg:flex-1 lg:gap-4">
            {/* 56px has no kit style: the drawn size in the kit's font (spec #520, Departs from Figma row 4). */}
            <p className="text-title-48 text-white lg:text-[56px] lg:leading-[1.2]">{value[locale]}</p>
            <p className="text-body-14 text-neutral-4 lg:text-body-16">{caption[locale]}</p>
          </li>
        ))}
      </ul>
    </PageContainer>
  );
}

/** `1275:57112`, phone `1358:28231`. */
function Story({ content: { title, paragraphs, pictures }, locale }: SectionProps<'story'>) {
  return (
    <PageContainer className="flex flex-col gap-4 md:py-10 lg:flex-row lg:items-start lg:gap-10 lg:py-20">
      <div className="flex flex-col gap-4 lg:min-w-0 lg:flex-1 lg:gap-10">
        <h2 className="text-title-28 text-neutral-1 lg:text-title-48">{title[locale]}</h2>
        {/* The gap is one empty line of the text. Paragraphs are plain strings with no id, and a text may repeat. */}
        <div className="flex flex-col gap-5 text-body-14 text-neutral-2 lg:gap-7 lg:text-body-18">
          {paragraphs[locale].map((paragraph, i) => <p key={i}>{paragraph}</p>)}
        </div>
      </div>
      {/* The drawn share of the content's width, 736 of 1360 (spec #520, Departs from Figma row 11). */}
      <div className="grid grid-cols-3 gap-2 lg:w-[calc(100%*736/1360)] lg:shrink-0">
        {pictures.map((picture) => (
          <Picture key={picture.id} picture={picture} locale={locale} sizes="(min-width: 1024px) 17vw, 33vw" className="aspect-square" />
        ))}
      </div>
    </PageContainer>
  );
}

/** `1275:57123`, phone `1358:28241`. */
function Philosophy({ content: { title, cards }, locale }: SectionProps<'philosophy'>) {
  return (
    <PageContainer className="flex flex-col gap-4 bg-neutral-6 md:py-10 lg:gap-10 lg:py-20">
      <h2 className="text-center text-title-28 text-neutral-1 lg:text-title-48">{title[locale]}</h2>
      <ul className="flex flex-col gap-4 lg:flex-row lg:gap-6">
        {cards.map((card) => (
          <li key={card.id} className="relative flex flex-col justify-end gap-1.5 px-4 pt-30 pb-5 text-white lg:h-130 lg:min-w-0 lg:flex-1 lg:gap-2.5 lg:p-6">
            <Picture picture={card.picture} locale={locale} sizes="(min-width: 1024px) 33vw, 100vw" className="absolute inset-0" />
            {/* Desktop's fade (1275:57126) on both widths; the phone draws a grey one and no picture (spec #520, Departs from Figma row 6). */}
            <div aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,#00000099_0%,#00000000_66.827%)]" />
            {/* 32px on 44px has no kit style: the drawn size in the kit's font (Departs from Figma row 4).
                `text-wrap`: the frame breaks "Tự nhiên để là chính / mình", not in two even lines as the site's headings do. */}
            <h3 className="relative text-wrap text-body-20 lg:text-[32px] lg:leading-11">{card.title[locale]}</h3>
            <p className="relative text-body-14 lg:text-body-18">{card.text[locale]}</p>
          </li>
        ))}
      </ul>
    </PageContainer>
  );
}

/** `1275:57135`, phone `1358:28252`. */
function Beliefs({ content: { title, picture, items }, locale }: SectionProps<'beliefs'>) {
  return (
    // Desktop draws nothing under the picture: it runs down to the footer.
    <PageContainer className="flex flex-col gap-4 md:py-10 lg:flex-row lg:items-start lg:gap-10 lg:pt-20 lg:pb-0">
      {/* The drawn share of the content's width, 541 of 1360 (spec #520, Departs from Figma row 11). */}
      <Picture picture={picture} locale={locale} sizes="(min-width: 1024px) 38vw, 100vw" className="h-60 lg:aspect-541/640 lg:h-auto lg:w-[calc(100%*541/1360)]" />
      {/* `lg:pb-20` keeps the text off the footer. It shows only below about 1280, where the picture is no taller than the text and this room. */}
      <div className="flex flex-col gap-4 lg:min-w-0 lg:flex-1 lg:gap-10 lg:pb-20">
        <h2 className="text-title-28 text-neutral-1 lg:text-title-48">{title[locale]}</h2>
        <ul className="flex flex-col gap-4 lg:gap-6">
          {items.map((item) => (
            <li key={item.id} className="flex flex-col gap-1 lg:gap-3">
              <h3 className="text-title-20 text-neutral-1 lg:text-title-24">{item.title[locale]}</h3>
              <p className="text-body-14 text-neutral-2 lg:text-body-18">{item.text[locale]}</p>
            </li>
          ))}
        </ul>
      </div>
    </PageContainer>
  );
}

/**
 * The About page's five sections, in one order on both widths. Every text, figure and picture is the read's. The desktop frame
 * is a wireframe: its layout and measures are built with the kit's fonts, letter case, line heights and colours (spec #520,
 * Departs from Figma rows 1 to 3). Only for `/about`.
 *
 * @summary The About page's five sections, drawn from its read.
 */
export function AboutView({ about, locale }: { about: About; locale: Locale }) {
  return (
    // `data-footer-flush`: both frames draw the footer straight under the last section.
    <div data-footer-flush className="flex w-full flex-col">
      <Opening content={about.opening} locale={locale} />
      <Figures content={about.figures} locale={locale} />
      <Story content={about.story} locale={locale} />
      <Philosophy content={about.philosophy} locale={locale} />
      <Beliefs content={about.beliefs} locale={locale} />
    </div>
  );
}
