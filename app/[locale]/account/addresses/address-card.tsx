import { Star01 } from '@untitledui/icons';
import { Button } from '@/components/ui/button';
import { addressLine } from '@/components/commerce/address-book-list';
import type { SavedAddress } from '@/lib/api/schemas/account';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { cn } from '@/lib/utils/cn';

/**
 * One saved Address as the account's address page draws it ("Account/ Address card", desktop `1297:30817` default and `1297:30858`
 * other, mobile `1357:27062` and `1357:27106`): "{recipient} | {phone}", the address line, "Sửa" on every card and "Đặt làm mặc định"
 * on the others. The default is a grey card with its badge ("Địa chỉ mặc định", "Mặc định" on a phone) and no second button.
 * There is no delete on a card: that is in the edit pop-up. `desktop` picks the badge's long or short text.
 *
 * @summary An Address as a card with its default badge, "Sửa" and "Đặt làm mặc định".
 */
export function AddressCard({ address, desktop, busy, dict, onEdit, onSetDefault }: {
  address: SavedAddress;
  desktop: boolean;
  /** A request is in flight: "Đặt làm mặc định" waits. */
  busy?: boolean;
  dict: Dictionary['addresses'];
  onEdit: (address: SavedAddress) => void;
  onSetDefault: (address: SavedAddress) => void;
}) {
  const badge = (
    <span className="inline-flex items-center gap-2 rounded-full border border-primary-3 bg-primary-2 px-3 py-1 text-body-12 whitespace-nowrap text-primary-4 lg:text-body-14">
      <Star01 aria-hidden className="size-5 fill-primary-4 lg:size-6" />
      {desktop ? dict.defaultBadge : dict.defaultBadgeShort}
    </span>
  );
  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-2xl border p-3 lg:rounded-3xl lg:p-6',
        address.isDefault ? 'border-neutral-4 bg-neutral-6' : 'border-neutral-5 bg-white',
      )}
    >
      <div className="flex items-center gap-2 lg:gap-3">
        <p className="text-body-16 text-neutral-1 lg:text-body-18">{address.recipient}</p>
        <span aria-hidden className="text-body-16 text-neutral-4">|</span>
        <p className="text-body-16 text-neutral-2">{address.phone}</p>
        {address.isDefault && desktop ? <span className="ml-auto">{badge}</span> : null}
      </div>
      <p className="text-body-14 text-neutral-2 lg:text-body-16">{addressLine(address)}</p>
      <div className="flex items-center justify-between gap-2 lg:justify-end">
        {address.isDefault && !desktop ? badge : <span className="lg:hidden" />}
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="outline" tone="black" onClick={() => onEdit(address)}>{dict.edit}</Button>
          {address.isDefault ? null : (
            <Button type="button" size="sm" disabled={busy} onClick={() => onSetDefault(address)}>{dict.setDefault}</Button>
          )}
        </div>
      </div>
    </div>
  );
}
