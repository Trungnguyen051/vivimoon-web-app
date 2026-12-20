import Image from 'next/image';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { Locale } from '@/lib/i18n/config';
import type { Product } from '@/lib/types';
import { productDetailsSchema } from '@/lib/api/schemas/catalog';
import { CardAccordion } from './card-accordion';

type DescriptionText = { id: string; title: string; intro?: string; lines: { id: string; text: string }[] };

function TextBody({ intro, lines }: Pick<DescriptionText, 'intro' | 'lines'>) {
  return (
    <>
      {intro ? <p>{intro}</p> : null}
      <ul className="list-disc ps-6">
        {lines.map((line) => <li key={line.id}>{line.text}</li>)}
      </ul>
    </>
  );
}

/**
 * "Mô tả sản phẩm" (spec #384). Desktop (1096:28941): a left card with the figures, the picture box
 * and the table, and a right panel with the three texts, as tall as the card and scrolled inside.
 * A phone (1129:4018, 1129:4055): the figures, the table, then the texts as accordions, the first open.
 *
 * @summary The product page's description of a lens; for the short spec line under its name use `buyBoxSpecLine`.
 */
export function ProductDescription({ title, figures, rows, texts, image }: {
  /** Everything already in the page's language. A figure with no value is left out by the caller. */
  title: string;
  figures: { id: string; label: string; value: string }[];
  rows: { id: string; name: string; value: string }[];
  texts: DescriptionText[];
  /** The desktop card's white box; absent leaves the box out. */
  image?: { src: string; alt: string };
}) {
  return (
    <section aria-labelledby="product-description-title" className="flex flex-col gap-4 lg:grid lg:grid-cols-[560px_minmax(0,1fr)] lg:gap-10">
      <div className="flex flex-col gap-4 lg:gap-6 lg:rounded-[32px] lg:bg-[linear-gradient(90deg,#fff7f4_2%,#e6d3af_169%)] lg:p-8">
        <h2 id="product-description-title" className="text-title-20 text-neutral-1 lg:text-title-48">{title}</h2>
        {figures.length ? (
          <ul className="grid grid-cols-2 gap-3 rounded-2xl bg-primary-5 p-4 lg:gap-x-6 lg:rounded-3xl lg:p-6">
            {figures.map((f) => (
              <li key={f.id} className="flex flex-col gap-0.5 lg:flex-row lg:items-center lg:gap-2">
                <span className="text-title-20 text-white lg:text-title-28">{f.value}</span>
                <span className="text-body-12 text-primary-3 lg:text-body-16">{f.label}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {image ? (
          <div className="relative h-60 overflow-hidden rounded-3xl bg-white max-lg:hidden">
            <Image src={image.src} alt={image.alt} fill className="object-cover" sizes="496px" />
          </div>
        ) : null}
        <dl className="flex flex-col lg:pt-4">
          {rows.map((row) => (
            <div key={row.id} className="flex items-start gap-4 border-b border-neutral-5 py-2.5 lg:gap-6 lg:border-neutral-4 lg:py-3">
              <dt className="w-24 shrink-0 text-body-12 text-neutral-3 lg:w-auto lg:text-body-14 lg:text-neutral-2">{row.name}</dt>
              <dd className="min-w-0 flex-1 text-body-14 text-neutral-1 lg:text-right">{row.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* The frame clips this panel at the card's height; it scrolls instead, so no line is lost, and takes focus so a keyboard can scroll it. */}
      <div tabIndex={0} className="flex flex-col gap-8 rounded-[32px] bg-neutral-6 p-8 max-lg:hidden lg:h-0 lg:min-h-full lg:overflow-y-auto">
        {texts.map((text) => (
          <div key={text.id} className="flex flex-col gap-2 text-body-16 text-neutral-1 not-first:border-t not-first:border-neutral-5 not-first:pt-8">
            <h3 className="text-title-28">{text.title}</h3>
            <TextBody intro={text.intro} lines={text.lines} />
          </div>
        ))}
      </div>

      <div className="lg:hidden">
        <CardAccordion items={texts.map((text) => ({ id: text.id, title: text.title, body: <TextBody intro={text.intro} lines={text.lines} /> }))} />
      </div>
    </section>
  );
}

/**
 * "Mô tả sản phẩm" from the read, or null when the lens carries none: the four figures from the
 * lens's specs and comfort, each left out when it has no value; rows and texts in the schema's order.
 */
export function descriptionFromRead(product: Product, dict: Dictionary, l: Locale) {
  if (!product.details) return null;
  const { table, texts, image } = product.details;
  const d = dict.pdp.description;
  const figures = ([
    ['waterContent', product.specs.waterContent],
    ['wearHours', product.comfort?.wearHours.toString()],
    ['graphicDiameter', product.specs.graphicDiameter],
    ['diameter', product.specs.diameter],
  ] as const).flatMap(([id, value]) => (value ? [{ id, label: d.figures[id], value }] : []));
  return {
    title: d.title,
    figures,
    rows: productDetailsSchema.shape.table.keyof().options.map((id) => ({ id, name: d.rows[id], value: table[id][l] })),
    texts: productDetailsSchema.shape.texts.keyof().options.map((id) => ({
      id, title: d.texts[id], intro: texts[id].intro?.[l], lines: texts[id].lines.map((line) => ({ id: line.id, text: line.text[l] })),
    })),
    image: image ? { src: image, alt: product.name } : undefined,
  };
}
