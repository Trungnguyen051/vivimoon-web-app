import { MarkerPin01, ShoppingCart01, Star01 } from '@untitledui/icons';
import { Button } from '@/components/ui/button';
import type { SavedAddress } from '@/lib/api/schemas/account';
import type { Dictionary } from '@/lib/i18n/dictionaries';

/** "{street}, {Phường/Xã}, {Tỉnh/Thành phố}", the one way every place writes an Address. */
export const addressLine = (a: Pick<SavedAddress, 'line1' | 'ward' | 'province'>) => `${a.line1}, ${a.ward}, ${a.province}`;

/**
 * The Address Book's list view from props (Figma 1098:76839 desktop, 1136:10999 mobile; empty 1098:76361):
 * a grey card for each Address with the default's badge, "Sửa" and "Sử dụng", the list scrolling inside the
 * pop-up and "Thêm địa chỉ" at the bottom, off at the account's limit. `desktop` picks the badge's long or short text.
 *
 * @summary The Address Book pop-up's list of Addresses, or its empty state.
 */
export function AddressBookList({
  addresses, limit, desktop, onUse, onEdit, onAdd, dict,
}: {
  addresses: SavedAddress[];
  limit: number;
  desktop: boolean;
  onUse: (address: SavedAddress) => void;
  onEdit: (address: SavedAddress) => void;
  onAdd: () => void;
  dict: Dictionary;
}) {
  const t = dict.addressBook;
  if (addresses.length === 0) {
    return (
      // Mobile 1136:10886: 64 circle with the pin, gap 12, 16 above and 8 below (+4 above for the dialog's 12 gap against the frame's 16).
      // Desktop 1098:76361: 96 circle around a 64 circle with the cart icon, gap 24, 40 each side, 400 high.
      <div className="flex flex-col items-center justify-center gap-3 pt-5 pb-2 lg:h-[400px] lg:gap-6 lg:px-10 lg:py-0">
        <div className="flex size-16 items-center justify-center rounded-full bg-primary-1 lg:size-24">
          <MarkerPin01 aria-hidden className="size-7 text-primary-4 lg:hidden" />
          <div className="hidden size-16 items-center justify-center rounded-full bg-primary-2 text-primary-4 lg:flex">
            <ShoppingCart01 aria-hidden className="size-8" />
          </div>
        </div>
        <p className="text-center text-body-16 text-neutral-1 lg:text-body-18">{t.empty}</p>
        <Button type="button" size="lg" className="max-lg:h-12" onClick={onAdd}>{t.addNow}</Button>
      </div>
    );
  }
  const row = (label: string, value: string) => (
    <div className="flex items-start justify-between gap-4 lg:items-center">
      <dt className="shrink-0 text-body-12 text-neutral-2 lg:text-body-16">{label}</dt>
      <dd className="min-w-0 text-right text-body-14 break-words text-neutral-1 lg:text-body-16">{value}</dd>
    </div>
  );
  return (
    <div className="flex min-h-0 flex-col gap-3 lg:gap-4">
      <ul className="flex min-h-0 flex-col gap-3 overflow-y-auto lg:gap-4" aria-label={t.title}>
        {addresses.map((a) => (
          <li key={a.id} className="flex flex-col gap-4 rounded-xl bg-neutral-6 p-3 lg:rounded-[24px] lg:p-4">
            <dl className="flex flex-col gap-2">
              {row(t.recipient, a.recipient)}
              {row(t.phone, a.phone)}
              {row(t.address, addressLine(a))}
            </dl>
            <div className="flex items-center justify-between gap-2">
              {a.isDefault ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-primary-3 bg-primary-2 px-3 py-1 text-body-12 whitespace-nowrap text-primary-4 lg:text-body-14">
                  <Star01 aria-hidden className="size-5 fill-primary-4 lg:size-6" />
                  {desktop ? t.defaultBadge : t.defaultBadgeShort}
                </span>
              ) : <span />}
              <div className="flex items-center gap-2">
                <Button type="button" size="sm" variant="outline" tone="black" onClick={() => onEdit(a)}>{t.edit}</Button>
                <Button type="button" size="sm" tone="black" onClick={() => onUse(a)}>{t.use}</Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Button type="button" size="lg" className="self-center" disabled={addresses.length >= limit} onClick={onAdd}>{t.add}</Button>
    </div>
  );
}
