import type { ImageProps } from 'next/image';
import { FadeImage } from '@/components/layout/fade-image';
import type { BodyBlock } from '@/lib/api/schemas/editorial';
import { cn } from '@/lib/utils/cn';

/**
 * A wide picture of a reading page: the one above the text and the ones between paragraphs (`1091:1485`, `1329:71740`,
 * `1141:12780`). It fills its column, 800 by 440 on desktop and 343 by 220 on a phone, and is cut from near the top, where a
 * face is. Give it the picture's words, or `alt=""` when the title beside it already says them.
 *
 * @summary A reading page's wide rounded picture, above the text or between its paragraphs.
 */
export function BodyPicture({ alt, className, ...props }: Pick<ImageProps, 'src' | 'alt' | 'loading' | 'className'>) {
  return (
    // The grey box: `className` goes on both, for the corners here and the cut in the picture.
    <div className={cn('w-full overflow-hidden rounded-2xl bg-neutral-5 lg:rounded-3xl', className)}>
      <FadeImage
        alt={alt}
        width={800}
        height={440}
        sizes="(min-width: 1024px) 800px, 100vw"
        className={cn('aspect-343/220 w-full rounded-2xl object-cover object-[50%_19.6%] lg:aspect-20/11 lg:rounded-3xl', className)}
        {...props}
      />
    </div>
  );
}

function Block({ block }: { block: BodyBlock }) {
  switch (block.kind) {
    case 'paragraph':
      return <p className="wrap-break-word whitespace-pre-line">{block.text}</p>;
    case 'subheading':
      // `text-wrap`: the frame fills the first line (`1141:12782`); headings are balanced everywhere else.
      return <h2 className="text-wrap wrap-break-word text-body-18 text-neutral-1 lg:text-title-28">{block.text}</h2>;
    case 'picture':
      return <BodyPicture src={block.src} alt={block.alt} />;
    default:
      return block satisfies never;
  }
}

/**
 * The one renderer of a body: its paragraphs, subheadings and pictures in order, with no markup read from the text (ADR-0032).
 * The column's width and place are the page's; the look is the Article frames' (`1091:1480`, `1141:12773`). For an answer or a
 * Guide's steps, which are not blocks, use their own parts.
 *
 * @summary Draws a body's blocks: paragraphs, subheadings and pictures.
 */
export function BodyBlocks({ blocks, className }: {
  blocks: BodyBlock[];
  /** For a page whose own frame draws the gap or the paragraphs' colour otherwise: 16px and grey at `1358:28159`, 12px and black at `1141:12773`. */
  className?: string;
}) {
  return (
    <div data-arrive="each" className={cn('flex flex-col gap-3 text-body-14 text-neutral-1 lg:gap-8 lg:text-body-18 lg:text-neutral-2', className)}>
      {blocks.map((block) => <Block key={block.id} block={block} />)}
    </div>
  );
}
