import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { SearchLg } from '@untitledui/icons';

/** Mirrors the kit's "01. Foundations" frame (Figma UI kit › Foundations) so the two can be compared side by side. */
const colors = {
  Primary: [
    ['Primary/01', 'bg-primary-1', '#F4F0E8'],
    ['Primary/02', 'bg-primary-2', '#EEE4D1'],
    ['Primary/03', 'bg-primary-3', '#C4B08E'],
    ['Primary/04', 'bg-primary-4', '#997E4F'],
    ['Primary/05', 'bg-primary-5', '#6B4F1D'],
    ['Primary/06', 'bg-primary-6', '#60543F'],
  ],
  Neutral: [
    ['Neutral/01', 'bg-neutral-1', '#1A1A1A'],
    ['Neutral/02', 'bg-neutral-2', '#595959'],
    ['Neutral/03', 'bg-neutral-3', '#999999'],
    ['Neutral/04', 'bg-neutral-4', '#CCCCCC'],
    ['Neutral/05', 'bg-neutral-5', '#E5E5E5'],
    ['Neutral/06', 'bg-neutral-6', '#F5F5F5'],
    ['Neutral/White', 'bg-white', '#FFFFFF'],
  ],
  'Cematic (trạng thái)': [
    ['Cematic/Red/01', 'bg-red-1', '#FFD7D7'],
    ['Cematic/Red/02', 'bg-red-2', '#D42E2E'],
    ['Cematic/Blue', 'bg-blue', '#0890FF'],
    ['Cematic/Green', 'bg-green', '#57AF53'],
    ['Cematic/Green 02', 'bg-green-2', '#57AF53 · 20%'],
  ],
} as const;

const titles = [
  ['Title/56', 'text-title-56', '56/64'],
  ['Title/48', 'text-title-48', '48/56'],
  ['Title/32', 'text-title-32', '32/48'],
  ['Title/28', 'text-title-28', '28/40'],
  ['Title/24', 'text-title-24', '24/36'],
  ['Title/20', 'text-title-20', '20/30'],
] as const;

const bodies = [
  ['Body/28', 'text-body-28', '28/40'],
  ['Body/24', 'text-body-24', '24/36'],
  ['Body/20', 'text-body-20', '20/30'],
  ['Body/18', 'text-body-18', '18/28'],
  ['Body/16', 'text-body-16', '16/24'],
  ['Body/14', 'text-body-14', '14/20'],
  ['Body/12', 'text-body-12', '12/16'],
  ['Body/9', 'text-body-9', '9/12'],
] as const;

const shadows = [
  ['1', 'shadow-1'],
  ['Card/1', 'shadow-card-1'],
  ['Bottom nav', 'shadow-bottom-nav'],
  ['Primary Button', 'shadow-primary-button'],
  ['Card/2', 'shadow-card-2'],
  ['Hạng thẻ', 'shadow-tier'],
] as const;

function Colors() {
  return (
    <section className="flex flex-col gap-10">
      <h2 className="text-title-32">Màu sắc</h2>
      {Object.entries(colors).map(([group, swatches]) => (
        <div key={group} className="flex flex-col gap-4">
          <h3 className="text-body-20 text-neutral-2">{group}</h3>
          <div className="flex flex-wrap gap-6">
            {swatches.map(([name, swatch, hex]) => (
              <div key={name} className="flex w-[200px] flex-col gap-2">
                <div className={`h-[118px] rounded-xl border border-neutral-5 ${swatch}`} />
                <span className="text-body-16">{name}</span>
                <span className="text-body-14 text-neutral-3">{hex}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

function Typography() {
  return (
    <section className="flex flex-col gap-6">
      <h2 className="text-title-32">Typography</h2>
      {[
        ...titles.map((t) => [...t, 'DFVN Mighty Wings', 'Lens cho từng khoảnh khắc'] as const),
        ...bodies.map((b) => [...b, 'UTM Avo', 'Vivimoon – lens chính hãng, êm mắt cả ngày dài'] as const),
      ].map(([name, style, metrics, family, sample]) => (
        <div key={name} className="flex items-center gap-10">
          <div className="flex w-[260px] shrink-0 flex-col">
            <span className="text-body-16">{name}</span>
            <span className="text-body-14 text-neutral-3">
              {family} · {metrics}
            </span>
          </div>
          <span className={`whitespace-nowrap ${style}`}>{sample}</span>
        </div>
      ))}
    </section>
  );
}

/** The corner steps the frames draw. 20, 28 and 40px are drawn too but are no step: write those as `rounded-[20px]`. */
const radii = [
  ['rounded-xs', '2px'],
  ['rounded-sm', '4px'],
  ['rounded-lg', '8px'],
  ['rounded-xl', '12px'],
  ['rounded-2xl', '16px'],
  ['rounded-3xl', '24px'],
  ['rounded-4xl', '32px'],
] as const;

function Corners() {
  return (
    <section className="flex flex-col gap-6">
      <h2 className="text-title-32">Bo góc</h2>
      <div className="flex flex-wrap gap-6">
        {radii.map(([name, size]) => (
          <div key={name} className="flex flex-col gap-2">
            <div data-testid={name} className={`h-[118px] w-[160px] border border-neutral-4 bg-neutral-6 ${name}`} />
            <span className="text-body-16">{name}</span>
            <span className="text-body-14 text-neutral-2">{size}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Effects() {
  return (
    <section className="flex flex-col gap-6">
      <h2 className="text-title-32">Hiệu ứng (Effect styles)</h2>
      <div className="flex flex-wrap gap-9 bg-neutral-6 p-6">
        {shadows.map(([name, shadow]) => (
          <div key={name} className="flex flex-col gap-4">
            <div className={`h-[118px] w-[202px] rounded-xl bg-white ${shadow}`} />
            <span className="text-body-14">{name}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

const meta = {
  title: 'Foundations',
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use to look up the theme's colour tokens (Primary, Neutral, Cematic) against the kit's Foundations frame, or to find a token's class and hex.
 *
 * @summary The colour tokens as swatches.
 */
export const ColorTokens: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  render: () => <Colors /> };
/**
 * Use to look up the title and body text styles with their font family and size/line height.
 *
 * @summary The title and body text styles.
 */
export const TextStyles: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  render: () => <Typography /> };
/**
 * Use to look up the shadow tokens (effect styles) on a neutral ground.
 *
 * @summary The shadow tokens as cards.
 */
export const EffectStyles: Story = { render: () => <Effects /> };
/**
 * Use to pick a corner size by its class; a size drawn in Figma that is a step here is never written as `rounded-[..px]`.
 *
 * @summary The corner radius scale, 2px to 32px.
 */
export const CornerRadii: Story = {
  render: () => <Corners />,
  play: async ({ canvas }) => {
    for (const [name, size] of radii) await expect(getComputedStyle(canvas.getByTestId(name)).borderRadius).toBe(size);
  },
};

/** The sizes the frames draw most icons at. */
const iconSizes = ['size-6', 'size-5', 'size-4'] as const;

/**
 * Use to size an icon: the class sets the box, and the line stays 1.5px at every size. An icon drawn with another line says so in
 * px with its own class, such as `stroke-1`.
 *
 * @summary The icon line, 1.5px at 24, 20 and 16px.
 */
export const IconLines: Story = {
  render: () => (
    <section className="flex flex-col gap-6">
      <h2 className="text-title-32">Nét icon</h2>
      <div className="flex gap-6">
        {[...iconSizes, 'size-6 stroke-1'].map((size) => (
          <div key={size} className="flex flex-col items-center gap-2">
            <SearchLg data-testid={size} className={size} />
            <span className="text-body-14 text-neutral-2">{size}</span>
          </div>
        ))}
      </div>
    </section>
  ),
  play: async ({ canvas }) => {
    const line = (size: string) => {
      const { strokeWidth, vectorEffect } = getComputedStyle(canvas.getByTestId(size).firstElementChild!);
      return [strokeWidth, vectorEffect];
    };
    for (const size of iconSizes) await expect(line(size)).toEqual(['1.5px', 'non-scaling-stroke']);
    await expect(line('size-6 stroke-1')).toEqual(['1px', 'non-scaling-stroke']);
  },
};
