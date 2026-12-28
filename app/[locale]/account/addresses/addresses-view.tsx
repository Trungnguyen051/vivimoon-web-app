'use client';
import { useState } from 'react';
import { MarkerPin01 } from '@untitledui/icons';
import { AccountEmptyState, AccountStickyBar, AccountTitle } from '@/components/layout/account-frame';
import { AddressBookForm } from '@/components/commerce/address-book';
import { useDesktop } from '@/components/commerce/use-desktop';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useOnce } from '@/features/auth/use-once';
import { useMemberRequest } from '@/features/session/use-member-request';
import { showToast } from '@/features/toast/toast-store';
import type { AddressList, SavedAddress } from '@/lib/api/schemas/account';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { AddressCard } from './address-card';

/** What the address page shows: whose account it is, its Addresses as the server read them, and the most it may save. */
export type AddressesViewProps = { memberId: string; list: AddressList; dict: Dictionary };

/** The pop-up that is open: a new Address, or one being edited. */
type Editing = { kind: 'add' } | { kind: 'edit'; address: SavedAddress };

/**
 * The address page below the frame (desktop `1297:30688`, empty `1297:30498`; mobile `1357:27037`, empty `1357:26991`): the title with the
 * add button at its right (a phone's sticky bar holds it, on every state), the Addresses as cards with the default first as the API
 * sent them, and the empty state. "Sửa" and the add button open the Address Book's form in a pop-up, drawn as the account frames (`1297:30926`, `1297:31072`),
 * which saves, deletes and toasts itself. "Đặt làm mặc định" sends `PATCH` and shows the list the route answers. At the limit the add button
 * is off, inside a focusable wrapper so its tooltip opens on hover and on focus. It takes the server page's read as props, so a story renders it
 * with mock data. Use `AddressBook` for the checkout's pop-up with the list.
 *
 * @summary The account's Address page: cards, add and edit pop-ups, set default, and the limit tooltip.
 */
export function AddressesView({ memberId, list: initial, dict }: AddressesViewProps) {
  const t = dict.addresses;
  const desktop = useDesktop();
  const { busy, once } = useOnce();
  const request = useMemberRequest(memberId);
  // shortcut: the list is state seeded from the server read and follows each route's answer; a later server re-read (router.refresh) for the same member is not adopted, upgrade if another screen starts to refresh this page.
  const [list, setList] = useState(initial);
  const [editing, setEditing] = useState<Editing | null>(null);
  const { addresses, limit } = list;
  const atLimit = addresses.length >= limit;

  async function setDefault(address: SavedAddress) {
    const result = await once(() => request<AddressList>(`/api/account/addresses/${address.id}`, { method: 'PATCH', body: { isDefault: true } }));
    if (!result) return;
    if (!result.ok) return showToast('error', t.failed);
    setList(result.data);
    showToast('success', t.toasts.defaultSet);
  }

  const addButton = (
    <Button type="button" size="lg" disabled={atLimit} onClick={() => setEditing({ kind: 'add' })} className="max-lg:h-12 max-lg:flex-1">
      {desktop ? t.add : t.addMobile}
    </Button>
  );

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <div className="flex items-end justify-between gap-6">
        <AccountTitle className="flex-1">{t.title}</AccountTitle>
        {/* The frame's sticky bar on a phone; from desktop the button sits at the title's right, so there is one button in the page. */}
        <AccountStickyBar className="lg:static lg:z-auto lg:flex lg:h-auto lg:w-auto lg:bg-transparent lg:p-0 lg:shadow-none">
          {atLimit ? (
            <Tooltip>
              <TooltipTrigger render={<span tabIndex={0} className="flex max-lg:flex-1 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring" />}>
                {addButton}
              </TooltipTrigger>
              <TooltipContent>{fill(t.limitReached, { limit })}</TooltipContent>
            </Tooltip>
          ) : addButton}
        </AccountStickyBar>
      </div>

      {addresses.length > 0 ? (
        <ul data-arrive="each" aria-label={t.listLabel} className="flex flex-col gap-4 lg:gap-6">
          {addresses.map((address) => (
            <li key={address.id}>
              <AddressCard address={address} desktop={desktop} busy={busy} dict={t} onEdit={(a) => setEditing({ kind: 'edit', address: a })} onSetDefault={setDefault} />
            </li>
          ))}
        </ul>
      ) : (
        <AccountEmptyState icon={<MarkerPin01 />} title={t.empty.title} text={desktop ? t.empty.desktopText : t.empty.mobileText} />
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => { if (!open) setEditing(null); }} disablePointerDismissal>
        {/* At most 90% of the screen's height, as Figma note 1297:31603 writes (90vh; dvh so a phone's browser bar does not cut it); the form's fields scroll inside. */}
        <DialogContent
          closeLabel={dict.addressBook.close}
          // The delete confirm is drawn over the list alone (`1297:31145`), so this pop-up hides under it and keeps what was typed.
          className="data-nested-dialog-open:invisible max-h-[90dvh] grid-rows-[auto_minmax(0,1fr)] sm:max-w-[343px] lg:max-w-[640px] lg:gap-6 lg:p-8"
        >
          {editing ? (
            <>
              <DialogTitle className="text-title-24 lg:text-title-32">{editing.kind === 'add' ? t.addTitle : dict.addressBook.editTitle}</DialogTitle>
              <div className="flex min-h-0 flex-col">
                <AddressBookForm
                  memberId={memberId}
                  address={editing.kind === 'edit' ? editing.address : undefined}
                  dict={dict}
                  toasts={t.toasts}
                  onChanged={setList}
                  account={{ onCancel: () => setEditing(null) }}
                  onBack={(toast, tone) => { setEditing(null); showToast(tone, toast); }}
                />
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
