'use client';
import { Building06, MarkerPin01 } from '@untitledui/icons';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { useDesktop } from './use-desktop';

/**
 * The link that opens the Address Book, at the right of checkout's section 1 heading: "Chọn từ địa chỉ đã lưu"
 * with the building icon on desktop (Figma 1098:76855), "Chọn địa chỉ đã lưu" with the pin on a phone (1136:11020).
 *
 * @summary Member-only link that opens the Address Book.
 */
export function AddressBookTrigger({ dict, onClick }: { dict: Dictionary; onClick: () => void }) {
  const desktop = useDesktop();
  const t = dict.addressBook;
  const Icon = desktop ? Building06 : MarkerPin01;
  return (
    <button
      type="button" onClick={onClick}
      className="flex shrink-0 items-center gap-1 rounded-sm text-body-12 text-primary-4 max-lg:tap-44 lg:gap-2 lg:text-body-18 lg:text-blue focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <Icon aria-hidden className="size-4 lg:size-6" />
      {desktop ? t.open : t.openShort}
    </button>
  );
}
