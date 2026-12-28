'use client';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { ApiResult } from '@/lib/api/client';
import { isPhone, phoneKey } from '@/lib/api/schemas/auth';
import { savedAddressSchema } from '@/lib/api/schemas/account';
import type {
  AddressCreate,
  AddressList,
  SavedAddress,
} from '@/lib/api/schemas/account';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { cn } from '@/lib/utils/cn';
import { useSessionStore } from '@/features/session/session-store';
import { useMemberRequest } from '@/features/session/use-member-request';
import { showToast } from '@/features/toast/toast-store';
import { useLocations } from '@/features/locations/use-locations';
import { AddressForm, type AddressFieldName } from './address-form';
import { AddressBookList } from './address-book-list';
import { useDesktop } from './use-desktop';

// Both halves of the phone's edit footer are equal (1136:11153): 24px of padding would let the longer label push its half wider.
const footerButton = 'max-lg:h-12 max-lg:flex-1 max-lg:px-3';
type View = { kind: 'list' } | { kind: 'form'; address?: SavedAddress };
/** In the order they sit on the form: the first one with an error is the one focused. */
const FIELDS = ['recipient', 'phone', 'email', 'province', 'ward', 'line1'] as const;
const EMPTY: AddressCreate = {
  recipient: '',
  phone: '',
  line1: '',
  ward: '',
  province: '',
};

/**
 * The add / edit view (Figma 1098:78433, 1136:11153): `AddressForm`, the default tick, "Xoá địa chỉ" (never on the default) and the save.
 * Exported for the account's address page, which opens it in its own pop-up (spec #425) and passes `toasts` for its own words; the
 * caller draws the title and the container. A save or a delete answers `onChanged` with the list, then `onBack` with the toast.
 */
export function AddressBookForm({
  memberId,
  address,
  dict,
  toasts,
  onBack,
  onChanged,
  account,
}: {
  /** Whose Addresses these are: nothing is saved once another member is signed in. */
  memberId: string | undefined;
  address?: SavedAddress;
  dict: Dictionary;
  /** The toast after a save of an existing Address and of a new one; the Address Book's own words when absent. */
  toasts?: { saved: string; added: string };
  onBack: (toast: string, tone: 'success' | 'neutral') => void;
  onChanged: (list: AddressList) => void;
  /**
   * Where the account page's frames (`1297:30926`, `1297:31072`, `1357:27166`, `1357:27320`) differ from checkout's (`1098:78433`,
   * `1136:11153`): "Huỷ" and the button label on add, the delete confirm and no email on a phone; `onCancel` is its "Huỷ".
   */
  account?: { onCancel: () => void };
}) {
  const t = dict.addressBook;
  const desktop = useDesktop();
  const memberRequest = useMemberRequest(memberId);
  // Drawn by every edit frame but the account's phone one; where it is not shown it is not sent, so a saved one stays.
  const showEmail = Boolean(address && (desktop || !account));
  const [confirming, setConfirming] = useState(false);
  const [values, setValues] = useState<AddressCreate>(
    address
      ? {
          recipient: address.recipient,
          phone: address.phone,
          email: address.email ?? '',
          line1: address.line1,
          ward: address.ward,
          province: address.province,
        }
      : EMPTY,
  );
  const [makeDefault, setMakeDefault] = useState(address?.isDefault ?? false);
  const [errors, setErrors] = useState<
    Partial<Record<AddressFieldName, string>>
  >({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const locations = useLocations(values.province);

  /** The failure's words come from the dictionary, by the error's code, never the route's English. */
  const failureText = (code: string) =>
    code === 'conflict' ? t.refused : t.failed;

  async function run(
    request: () => Promise<ApiResult<AddressList> | null>,
    toast: string,
    tone: 'success' | 'neutral' = 'success',
  ) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setFailure(null);
    const result = await request();
    sending.current = false;
    setBusy(false);
    if (!result) return;
    if (!result.ok) {
      // The failure is said on the form, so the delete confirm closes over it.
      setConfirming(false);
      return setFailure(failureText(result.error.code));
    }
    onChanged(result.data);
    onBack(toast, tone);
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    const next: Partial<Record<AddressFieldName, string>> = {};
    for (const key of FIELDS)
      if (key !== 'email' && !values[key].trim()) next[key] = dict.checkout.errors.required;
    const phone = phoneKey(values.phone);
    if (!next.phone && !isPhone(phone)) next.phone = dict.checkout.errors.invalidPhone;
    const { email = '', ...fields } = { ...values, phone };
    if (showEmail && email && !savedAddressSchema.shape.email.safeParse(email).success)
      next.email = dict.checkout.errors.invalidEmail;
    setErrors(next);
    const wrong = FIELDS.find((key) => next[key]);
    if (wrong) {
      // Note 1297:31595: the form goes to the first field with an error.
      const field = document.getElementById(`book-${wrong}`);
      field?.scrollIntoView?.({ block: 'center' });
      // A select that is off cannot take the focus: "Thử lại" does after a failed read, the province while its wards load.
      const target = field?.matches(':disabled') ? field.closest('[data-slot="place"]')?.querySelector<HTMLElement>('button:enabled') : field;
      target?.focus({ preventScroll: true });
      return;
    }
    const sent = showEmail ? { ...fields, email } : fields;
    const promote = makeDefault && !address?.isDefault;
    void run(
      () =>
        address
          ? memberRequest<AddressList>(`/api/account/addresses/${address.id}`, {
              method: 'PATCH',
              body: { ...sent, ...(promote ? { isDefault: true } : {}) },
            })
          : memberRequest<AddressList>('/api/account/addresses', {
              method: 'POST',
              body: { ...sent, ...(promote ? { isDefault: true } : {}) },
            }),
      address ? (toasts?.saved ?? t.saved) : (toasts?.added ?? t.added),
    );
  }

  /** Acts at once at checkout (ADR 0038); the account page asks first. */
  function remove() {
    void run(
      () => memberRequest<AddressList>(`/api/account/addresses/${address!.id}`, { method: 'DELETE' }),
      t.removed,
      'neutral',
    );
  }

  return (
    <form
      onSubmit={save}
      noValidate
      className="flex min-h-0 flex-col gap-3 lg:gap-6"
    >
      {/* The fields scroll; the buttons under them stay in sight (note 1357:27644). The side padding keeps a focus ring whole. */}
      <div className="-mx-1 flex min-h-0 flex-col gap-3 overflow-y-auto px-1 lg:gap-6">
        {failure ? (
          <Alert variant="destructive">
            <AlertDescription>{failure}</AlertDescription>
          </Alert>
        ) : null}
        <AddressForm
          showEmail={showEmail}
          // The phone edit frames (1136:11153, 1357:27320) write no " *"; the add view does.
          marks={!address}
          provincePlaceholder={account && !desktop ? dict.addresses.selectProvinceShort : undefined}
          values={values}
          errors={errors}
          dict={dict}
          idPrefix="book-"
          onChange={(field, value) => {
            setValues((v) => ({ ...v, [field]: value }));
            setErrors((e) => ({ ...e, [field]: undefined }));
          }}
          locations={{
            provinces: locations.provinces,
            wards: locations.wards,
            provincesLoading: locations.provincesLoading,
            wardsLoading: locations.wardsLoading,
            failed: locations.failed,
            onRetry: locations.retry,
          }}
        />
        <label className="text-body-14 text-neutral-1 lg:text-body-16 flex items-center gap-2">
          <Checkbox
            // The desktop edit frames (1098:78433, 1297:31072) draw it round.
            className={address ? 'lg:rounded-full' : undefined}
            checked={makeDefault}
            disabled={address?.isDefault}
            onCheckedChange={setMakeDefault}
          />
          {t.setDefault}
        </label>
      </div>
      <div className="flex shrink-0 flex-wrap gap-3 lg:justify-end lg:gap-2.5">
        {account && !address ? (
          <Button type="button" variant="outline" tone="red" size="lg" className="max-lg:h-12" onClick={account.onCancel}>
            {dict.addresses.cancel}
          </Button>
        ) : null}
        {address && !address.isDefault ? (
          <Button
            type="button"
            variant="outline"
            tone="red"
            size="lg"
            disabled={busy}
            className={footerButton}
            onClick={account ? () => setConfirming(true) : remove}
          >
            {t.remove}
          </Button>
        ) : null}
        <Button
          type="submit"
          size="lg"
          disabled={busy}
          className={footerButton}
        >
          {address ? t.saveEdit : account ? dict.addresses.addSubmit : t.saveNew}
        </Button>
      </div>
      {account && address ? (
        // `1297:31145`, `1357:27392`; a press outside does not close it (note `1297:31603`).
        <Dialog open={confirming} onOpenChange={setConfirming} disablePointerDismissal>
          <DialogContent closeLabel={dict.addressBook.close} className="lg:max-w-[480px]">
            <DialogTitle>{dict.addresses.deleteConfirm.title}</DialogTitle>
            <DialogDescription>{fill(dict.addresses.deleteConfirm.body, { name: address.recipient })}</DialogDescription>
            <div className="flex gap-3">
              <Button type="button" variant="outline" size="lg" className="flex-1" onClick={() => setConfirming(false)}>
                {dict.addresses.deleteConfirm.cancel}
              </Button>
              <Button type="button" tone="red" size="lg" className="flex-1" disabled={busy} onClick={remove}>
                {t.remove}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </form>
  );
}

function AddressBookContent({
  memberId,
  onClose,
  onUse,
  dict,
}: {
  memberId: string | undefined;
  onClose: () => void;
  onUse: (address: SavedAddress) => void;
  dict: Dictionary;
}) {
  const t = dict.addressBook;
  const desktop = useDesktop();
  const [view, setView] = useState<View>({ kind: 'list' });
  const [list, setList] = useState<AddressList | null>(null);
  const [failed, setFailed] = useState(false);

  const memberRequest = useMemberRequest(memberId);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    void memberRequest<AddressList>('/api/account/addresses').then((result) => {
      if (cancelled || !result) return;
      setFailed(!result.ok);
      if (result.ok) setList(result.data);
    });
    return () => {
      cancelled = true;
    };
    // `memberRequest` is new at each render, and another member gets a pop-up of their own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const title =
    view.kind === 'list' ? t.title : view.address ? t.editTitle : t.add;
  return (
    <>
      <DialogTitle className="text-title-24 lg:text-title-32">
        {title}
      </DialogTitle>
      {/* The form scrolls its own fields. */}
      <div className={cn('flex min-h-0 flex-col', view.kind === 'list' && 'overflow-y-auto')}>
        {view.kind === 'form' ? (
          <AddressBookForm
            key={view.address?.id ?? 'new'}
            memberId={memberId}
            address={view.address}
            dict={dict}
            onChanged={setList}
            onBack={(toast, tone) => {
              setView({ kind: 'list' });
              showToast(tone, toast); // the delete toast is drawn with the neutral dark edge (1098:79034)
            }}
          />
        ) : failed ? (
          <Alert variant="destructive">
            <AlertDescription>
              {t.loadFailed}{' '}
              <button
                type="button"
                className="underline"
                onClick={() => setAttempt((n) => n + 1)}
              >
                {t.retry}
              </button>
            </AlertDescription>
          </Alert>
        ) : list ? (
          <AddressBookList
            addresses={list.addresses}
            limit={list.limit}
            desktop={desktop}
            dict={dict}
            onAdd={() => setView({ kind: 'form' })}
            onEdit={(address) => setView({ kind: 'form', address })}
            onUse={(address) => {
              onUse(address);
              onClose();
              showToast(
                'success',
                fill(t.applied, { name: address.recipient }),
              );
            }}
          />
        ) : null}
      </div>
    </>
  );
}

/**
 * The Address Book pop-up (Figma 1098:76839 and 1434:29077): the member's saved Addresses, with add, edit,
 * set-default and delete in the same pop-up. "Sử dụng" hands the Address to `onUse` and closes; saving or
 * deleting returns to the list with a toast. Reads and writes `/api/account/addresses`. Built once for checkout
 * and the account pages; a delete here acts at once, the account page's edit pop-up asks first (ADR 0038).
 *
 * @summary Pop-up listing a member's saved Addresses, with add, edit, set default and delete.
 */
export function AddressBook({
  open,
  onOpenChange,
  onUse,
  dict,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUse: (address: SavedAddress) => void;
  dict: Dictionary;
}) {
  const memberId = useSessionStore((s) => s.user?.id);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel={dict.addressBook.close}
        className="max-h-[calc(100dvh-4rem)] grid-rows-[auto_minmax(0,1fr)] sm:max-w-[343px] lg:max-w-[640px] lg:gap-6 lg:p-8"
      >
        {/* Keyed by the member, as the account's pages are: another one who signs in starts afresh (B4). */}
        <AddressBookContent
          key={memberId}
          memberId={memberId}
          onClose={() => onOpenChange(false)}
          onUse={onUse}
          dict={dict}
        />
      </DialogContent>
    </Dialog>
  );
}
