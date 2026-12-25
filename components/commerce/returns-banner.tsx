import { FadeImage } from '@/components/layout/fade-image';
import { cn } from '@/lib/utils/cn';

/**
 * The returns banner: one picture whose words are drawn into it, so `alt` says them. Not a link
 * (spec #365, designer gap 8). Products Home (`1094:5981`, mobile `1122:496`) runs it in its own
 * white band; the product page (`1095:27938`, mobile `1129:4077`) sets it inside the page's gutter,
 * with a 16px corner on a phone. For a picture that opens a page use `HeroCarousel`.
 *
 * @summary The returns promise as one picture, not a link.
 */
export function ReturnsBanner({ src, alt, placement = 'home' }: {
  src: string; alt: string;
  /** Which frame it follows: Products Home's band, or the product page's gutter. */
  placement?: 'home' | 'page';
}) {
  const page = placement === 'page';
  return (
    <section className={page ? undefined : 'bg-white px-4 py-10 lg:px-10 lg:py-20'}>
      <div className={cn('relative h-32.5 overflow-hidden bg-neutral-5 lg:aspect-[1744/660] lg:h-auto lg:rounded-[40px]', page ? 'rounded-2xl' : 'rounded-[20px]')}>
        <FadeImage src={src} alt={alt} fill className="object-cover" sizes="100vw" />
      </div>
    </section>
  );
}
