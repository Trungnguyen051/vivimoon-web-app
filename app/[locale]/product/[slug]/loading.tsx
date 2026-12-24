'use client';
import Image from 'next/image';
import { GalleryPictureMorph } from '@/components/commerce/picture-morph';
import { PageContainer } from '@/components/layout/page-container';
import { PageTransition } from '@/components/layout/page-transition';
import { CardPictureUnder, useKnown } from '@/components/prototype/arrival';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils/cn';

const Grey = ({ className }: { className: string }) => <Skeleton className={cn('bg-neutral-5', className)} />;

/** PROTOTYPE (#579). The product page's outline, with the real picture in its place so the card's picture grows into it. */
export default function Loading() {
  const known = useKnown();
  if (!known) return null;
  const { product } = known;
  return (
    <PageTransition>
      <PageContainer className="pt-0 pb-8 md:pt-0 md:pb-8 lg:pb-20" aria-busy>
        <div className="py-3 lg:py-4"><Grey className="h-4 w-52 lg:h-6" /></div>
        <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,624px)_minmax(0,1fr)] lg:gap-14 lg:pt-2">
          <div className="flex min-w-0 flex-col gap-2 lg:grid lg:grid-cols-[88px_minmax(0,1fr)] lg:gap-4">
            <div className="relative -mx-4 aspect-square overflow-hidden bg-neutral-6 md:-mx-10 lg:col-start-2 lg:mx-0 lg:rounded-3xl">
              {product?.image ? (
                <GalleryPictureMorph productId={product.id}>
                  <CardPictureUnder productId={product.id}>
                    <Image src={product.image} alt="" fill className="object-cover lg:rounded-3xl" sizes="(min-width: 1024px) 520px, 100vw" loading="eager" />
                  </CardPictureUnder>
                </GalleryPictureMorph>
              ) : null}
            </div>
            <div className="flex gap-2 overflow-hidden lg:col-start-1 lg:row-start-1 lg:h-0 lg:min-h-full lg:flex-col lg:gap-3">
              {Array.from({ length: product && product.count > 1 ? product.count : 0 }, (_, i) => <Grey key={i} className="size-14 shrink-0 lg:size-[88px]" />)}
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-1.5 lg:gap-3">
            <Grey className="h-9 w-56 lg:h-15 lg:w-96" />
            <Grey className="h-4 w-40 lg:h-6 lg:w-64" />
            <Grey className="mt-3 h-8 w-44" />
            <Grey className="mt-3 h-40 w-full" />
            <Grey className="mt-3 h-12 w-full" />
            <div className="h-screen" />
          </div>
        </div>
      </PageContainer>
    </PageTransition>
  );
}
