import { MarkerPin01 } from '@untitledui/icons';
import type { Dictionary } from '@/lib/i18n/dictionaries';

/**
 * The link that opens the Address Book, at the right of checkout's section 1 heading: "Sổ địa chỉ" with the pin, the same on
 * both widths but for the size of its words (`2649:72700`, `2649:72659`).
 *
 * @summary Member-only link that opens the Address Book.
 */
export function AddressBookTrigger({ dict, onClick }: { dict: Dictionary; onClick: () => void }) {
  return (
    <button
      type="button" onClick={onClick}
      className="flex shrink-0 items-center gap-2 rounded-sm text-body-16 text-blue max-lg:tap-44 lg:text-body-18 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <MarkerPin01 aria-hidden className="size-6" />
      {dict.addressBook.title}
    </button>
  );
}
