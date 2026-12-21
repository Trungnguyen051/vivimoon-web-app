'use client';
import { useState } from 'react';
import { MarkerPin01, Edit01, Plus } from '@untitledui/icons';
import { apiRequest } from '@/lib/api/client';
import type { AddressCreate, AddressList, SavedAddress } from '@/lib/api/schemas/account';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AddressForm, type AddressFieldName } from '@/components/commerce/address-form';
import { useLocations } from '@/features/locations/use-locations';

type AddressDict = Dictionary['addresses'];
type FormState = AddressCreate;

const EMPTY_FORM: FormState = {
  recipient: '', phone: '', line1: '', ward: '', province: '',
};

/**
 * Strips `id`/`isDefault` off a `SavedAddress` before it seeds edit-form
 * state. Without this, a non-default address's `isDefault: false` rides
 * along untouched by any field editor and gets PATCHed back verbatim —
 * `addressPatchSchema` only accepts `isDefault: true` or absent, so editing
 * any non-default address would 400.
 */
function toFormState(address: SavedAddress): FormState {
  const { id: _id, isDefault: _isDefault, ...fields } = address;
  return fields;
}

function AddressEditor({
  initial, dict, fullDict, busy, onSubmit, onCancel, onDelete,
}: {
  initial: FormState; dict: AddressDict; fullDict: Dictionary; busy: boolean;
  onSubmit: (form: FormState) => void; onCancel: () => void; onDelete?: () => void;
}) {
  const [form, setForm] = useState<FormState>(initial);
  const [errors, setErrors] = useState<Partial<Record<AddressFieldName, string>>>({});
  const locations = useLocations(form.province);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const next: Partial<Record<AddressFieldName, string>> = {};
    for (const key of ['recipient', 'phone', 'line1', 'ward', 'province'] as const) {
      if (!form[key].trim()) next[key] = dict.errors.required;
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onSubmit(form);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 rounded-lg border p-4">
      <AddressForm
        values={form} errors={errors} dict={fullDict} idPrefix="address-"
        onChange={(field, value) => setForm((f) => ({ ...f, [field]: value }))}
        locations={{
          provinces: locations.provinces, wards: locations.wards, provincesLoading: locations.provincesLoading,
          wardsLoading: locations.wardsLoading, failed: locations.failed, onRetry: locations.retry,
        }}
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>{dict.save}</Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>{dict.cancel}</Button>
        {onDelete ? <Button type="button" variant="outline" onClick={onDelete} disabled={busy} className="ml-auto">{dict.delete}</Button> : null}
      </div>
    </form>
  );
}

export function AddressesManager({ initialAddresses, dict, fullDict }: { initialAddresses: SavedAddress[]; dict: AddressDict; fullDict: Dictionary }) {
  const [addresses, setAddresses] = useState(initialAddresses);
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(form: FormState) {
    setBusy(true);
    setError(null);
    const result = await apiRequest<AddressList>('/api/account/addresses', { method: 'POST', body: form });
    setBusy(false);
    if (!result.ok) return setError(result.error.message);
    setAddresses(result.data.addresses);
    setEditingId(null);
  }

  async function handleEdit(id: string, form: FormState) {
    setBusy(true);
    setError(null);
    const result = await apiRequest<AddressList>(`/api/account/addresses/${id}`, { method: 'PATCH', body: form });
    setBusy(false);
    if (!result.ok) return setError(result.error.message);
    setAddresses(result.data.addresses);
    setEditingId(null);
  }

  async function handleSetDefault(id: string) {
    setBusy(true);
    setError(null);
    const result = await apiRequest<AddressList>(`/api/account/addresses/${id}`, { method: 'PATCH', body: { isDefault: true } });
    setBusy(false);
    if (!result.ok) return setError(result.error.message);
    setAddresses(result.data.addresses);
  }

  async function handleDelete(id: string) {
    setBusy(true);
    setError(null);
    const result = await apiRequest<AddressList>(`/api/account/addresses/${id}`, { method: 'DELETE' });
    setBusy(false);
    if (!result.ok) return setError(result.error.message);
    setAddresses(result.data.addresses);
  }

  return (
    <div className="flex flex-col gap-4">
      {error ? (
        <Alert variant="destructive" className="border-destructive/40">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {addresses.length === 0 && editingId !== 'new' ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><MarkerPin01 /></EmptyMedia>
            <EmptyTitle>{dict.empty}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="flex flex-col gap-3">
          {addresses.map((address) =>
            editingId === address.id ? (
              <li key={address.id}>
                <AddressEditor
                  fullDict={fullDict} initial={toFormState(address)} dict={dict} busy={busy}
                  onSubmit={(form) => handleEdit(address.id, form)}
                  onCancel={() => setEditingId(null)}
                  onDelete={address.isDefault ? undefined : () => handleDelete(address.id)}
                />
              </li>
            ) : (
              <li key={address.id}>
                <div className="flex flex-col gap-1 rounded-sm border p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{address.recipient}</span>
                      {address.isDefault ? <Badge variant="outline" className="rounded-none border-primary text-primary">{dict.default}</Badge> : null}
                    </div>
                    <Button type="button" size="icon-sm" variant="ghost" aria-label={dict.edit} disabled={busy} onClick={() => setEditingId(address.id)}>
                      <Edit01 />
                    </Button>
                  </div>
                  <p className="text-sm">{address.phone}</p>
                  <p className="text-sm">
                    {address.line1}, {address.ward}, {address.province}
                  </p>
                  {!address.isDefault ? (
                    <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => handleSetDefault(address.id)} className="mt-2 self-start">
                      {dict.setDefault}
                    </Button>
                  ) : null}
                </div>
              </li>
            ),
          )}
        </ul>
      )}

      {editingId === 'new' ? (
        <AddressEditor fullDict={fullDict} initial={EMPTY_FORM} dict={dict} busy={busy} onSubmit={handleCreate} onCancel={() => setEditingId(null)} />
      ) : (
        <Button type="button" onClick={() => setEditingId('new')} className="self-start">
          <Plus /> {dict.addNew}
        </Button>
      )}
    </div>
  );
}
