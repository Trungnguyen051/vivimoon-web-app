import Image from 'next/image';

/**
 * Products Home's returns banner (Figma `1094:5981`, mobile `1122:496`): one picture whose words
 * are drawn into it, so `alt` says them. Not a link (spec #365, designer gap 8). For a picture
 * that opens a page use `HeroCarousel`.
 *
 * @summary The returns promise as one picture, not a link.
 */
export function ReturnsBanner({ src, alt }: { src: string; alt: string }) {
  return (
    <section className="bg-white px-4 py-10 lg:px-10 lg:py-20">
      <div className="relative h-32.5 overflow-hidden rounded-[20px] lg:aspect-[1744/660] lg:h-auto lg:rounded-[40px]">
        <Image src={src} alt={alt} fill className="object-cover" sizes="100vw" />
      </div>
    </section>
  );
}
