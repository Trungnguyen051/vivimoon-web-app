import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ChevronLeft, ChevronRight } from '@untitledui/icons';
import { Button, buttonTones } from './button';

type Section = 'variants' | 'disabled' | 'link';

/**
 * Mirrors the kit's Button frame (UI kit › Buttons & Actions), one section at a time: `variants`
 * shows solid then outline in gold, black, white and red, `disabled` the Disable colour of each,
 * `link` the link and the icon buttons. Each section shows both sizes. Desktop renders at 1440,
 * Mobile at 375 — the kit's Device property is the `lg` breakpoint, not a prop.
 */
function Matrix({ size, section }: { size: 'lg' | 'sm'; section: Section }) {
  return (
    <div className="flex flex-col gap-6">
      {section !== 'link' &&
        (['solid', 'outline'] as const).map((variant) => (
          <div key={variant} className="flex flex-wrap items-center gap-6">
            {section === 'variants' &&
              buttonTones.map((tone) => (
                <Button key={tone} variant={variant} tone={tone} size={size}>
                  Text
                </Button>
              ))}
            {section === 'disabled' && (
              <Button variant={variant} size={size} disabled>
                Text
              </Button>
            )}
          </div>
        ))}
      {section === 'link' && (
        <div className="flex flex-wrap items-center gap-6">
          <Button variant="link" size={size}>
            Text
          </Button>
          <Button variant="solid" size={size}>
            <ChevronLeft />
            Text
            <ChevronRight />
          </Button>
          <Button variant="link" size={size}>
            Text
            <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  );
}

function Sheet({ section }: { section: Section }) {
  return (
    // Neutral/06 behind the matrix, as in the kit frame, so white buttons stay visible.
    <div className="flex flex-col gap-12 bg-neutral-6 p-6">
      <Matrix size="lg" section={section} />
      <Matrix size="sm" section={section} />
    </div>
  );
}

const meta = { title: 'UI/Button', component: Button } satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use to pick a variant and tone: solid and outline in gold, black, white and red, at both sizes, drawn at the desktop width.
 *
 * @summary Solid and outline buttons in every tone on desktop.
 */
export const Variants: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D7); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'desktop' } }, render: () => <Sheet section="variants" /> };

/**
 * Use to check the kit's Disable colour on a solid and an outline button, at both sizes, drawn at the desktop width.
 *
 * @summary Disabled solid and outline buttons on desktop.
 */
export const Disabled: Story = { globals: { viewport: { value: 'desktop' } }, render: () => <Sheet section="disabled" /> };

/**
 * Use for the link variant and for buttons with leading or trailing chevrons, at both sizes, drawn at the desktop width.
 *
 * @summary Link button and icon buttons on desktop.
 */
export const LinkAndIcons: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2, D4); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'desktop' } }, render: () => <Sheet section="link" /> };

/**
 * Use to pick a variant and tone: solid and outline in gold, black, white and red, at both sizes, drawn at the mobile width.
 *
 * @summary Solid and outline buttons in every tone on mobile.
 */
export const VariantsMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D7); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'mobile' } }, render: () => <Sheet section="variants" /> };

/**
 * Use to check the kit's Disable colour on a solid and an outline button, at both sizes, drawn at the mobile width.
 *
 * @summary Disabled solid and outline buttons on mobile.
 */
export const DisabledMobile: Story = { globals: { viewport: { value: 'mobile' } }, render: () => <Sheet section="disabled" /> };

/**
 * Use for the link variant and for buttons with leading or trailing chevrons, at both sizes, drawn at the mobile width.
 *
 * @summary Link button and icon buttons on mobile.
 */
export const LinkAndIconsMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2, D4); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'mobile' } }, render: () => <Sheet section="link" /> };
