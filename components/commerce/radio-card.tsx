import Image, { type StaticImageData } from 'next/image';
import { RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils/cn';

/**
 * One checkout option (Figma 1097:68315 desktop, 1133:8658 mobile; picked state 1098:72279 and 1133:9229): the kit's radio, a grey icon tile, then the label. Picked: a Primary/04 border on the white fill, at both widths, as the desktop frame 1098:72279 draws it.
 * The mobile frame `1133:9229` draws a Primary/01 fill, and it is not applied: the designer's answer of 21 Dec is that the desktop look is used on mobile too (spec #436, D6).
 * Give `icon` for a glyph or `mark` for a picture that fills the tile (the MoMo mark). The cards of one choice sit in one `RadioGroup`, which holds the pick.
 *
 * @summary Option card with a radio, an icon tile and a label.
 */
export function RadioCard({
  value, icon: Icon, mark, title, className,
}: {
  value: string;
  icon?: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  /** An imported picture that fills the icon tile instead of a glyph. */
  mark?: StaticImageData;
  title: React.ReactNode;
  className?: string;
}) {
  return (
    <label
      className={cn(
        'flex min-w-0 cursor-pointer items-center gap-2.5 rounded-xl border border-neutral-5 bg-white p-3 transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 lg:gap-6 has-data-checked:border-primary-4 lg:rounded-2xl lg:p-4',
        className,
      )}
    >
      <RadioGroupItem value={value} />
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <span className={cn('relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg lg:size-12 lg:rounded-2xl', !mark && 'bg-neutral-6')}>
          {mark ? <Image src={mark} alt="" fill sizes="48px" className="object-cover" /> : null}
          {Icon ? <Icon aria-hidden className="size-[18px] lg:size-6" /> : null}
        </span>
        <span className="min-w-0 text-body-14 text-neutral-1 lg:text-body-18">{title}</span>
      </span>
    </label>
  );
}
