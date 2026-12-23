import Image from 'next/image';
import { PageContainer } from '@/components/layout/page-container';
import { FieldDescription } from '@/components/ui/field';

/**
 * The top of the two lookup pages: a grey band, over it a white card with an eyebrow, the page's `h1`, a line of text and the
 * form (`children`). Desktop (`1329:70173`, loyalty `972:5090`) puts the text left and the form in its own card right; a phone
 * (`2301:66520`, loyalty `1140:11943`) stacks all of it in one card. It brings its own side gutter and bottom room, so place
 * it straight in the page, outside `PageContainer`. Not a marketing hero: for that use `HeroCarousel`.
 *
 * @summary The order tracking and loyalty lookup hero: grey band, card with eyebrow, title, text and the lookup form.
 */
export function LookupHero({ eyebrowIcon, eyebrow, title, text, picture, children }: {
  /** 24px on desktop, 16px on a phone; a page whose widths draw different icons passes both and hides one. */
  eyebrowIcon: React.ReactNode;
  eyebrow: string;
  /** The page's `h1`. */
  title: string;
  text: string;
  /** Fills the grey band. None is drawn yet. */
  picture?: string;
  /** The lookup form. */
  children: React.ReactNode;
}) {
  return (
    <section className="pb-8 lg:pb-20">
      <div data-slot="lookup-band" className="relative h-45 bg-neutral-6 lg:h-100 lg:bg-[#e5e5e5]">
        {picture ? <Image src={picture} alt="" fill sizes="100vw" className="object-cover" /> : null}
      </div>
      <PageContainer className="relative -mt-[70px] py-0 md:py-0 lg:-mt-[83px]">
        <div
          data-slot="lookup-card"
          className="mx-auto flex max-w-[1200px] flex-col gap-4 rounded-[20px] bg-white p-5 drop-shadow-[0_8px_12px_#00000014] lg:flex-row lg:items-start lg:gap-12 lg:rounded-[40px] lg:p-10 lg:shadow-card-1 lg:drop-shadow-none"
        >
          <div className="flex min-w-0 flex-col gap-4 lg:flex-1 lg:gap-5">
            <p className="flex items-center gap-1.5 text-body-12 text-primary-4 lg:gap-2 lg:text-body-16">
              <span aria-hidden className="flex shrink-0 [&_svg]:size-4 [&_svg]:stroke-[1.5] lg:[&_svg]:size-6">{eyebrowIcon}</span>
              {eyebrow}
            </p>
            <div className="flex flex-col gap-4 lg:gap-2">
              {/* Desktop fills the title with the frames' `color/ink` #111, which has no token. */}
              <h1 className="text-title-24 text-neutral-1 lg:text-title-48 lg:text-[#111]">{title}</h1>
              <p className="text-body-14 text-neutral-2 lg:text-body-16">{text}</p>
            </div>
          </div>
          <div className="lg:w-115 lg:shrink-0 lg:rounded-[24px] lg:border lg:border-primary-2 lg:p-8 lg:shadow-card-2">
            {children}
          </div>
        </div>
      </PageContainer>
    </section>
  );
}

/**
 * The grey line with an icon under a lookup form's button, inside `LookupHero`. For a field's error use `FieldError`.
 *
 * @summary Icon and hint line under a lookup form's button.
 */
export function LookupHelper({ id, icon, children }: {
  /** For the field's `aria-describedby`. */
  id?: string;
  /** 24px on desktop, 16px on a phone; a form whose widths draw different icons passes both and hides one. */
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <FieldDescription className="flex items-center justify-center gap-1.5 text-neutral-3 lg:gap-2">
      <span aria-hidden className="flex shrink-0 [&_svg]:size-4 [&_svg]:stroke-[2.25] lg:[&_svg]:size-6 lg:[&_svg]:stroke-[1.5]">
        {icon}
      </span>
      <span id={id} className="min-w-0">{children}</span>
    </FieldDescription>
  );
}
