'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ACCOUNT_NAME_LENGTH, type AccountPatch } from '@/lib/api/schemas/account';
import { genderSchema, userSchema, type User } from '@/lib/api/schemas/auth';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { cn } from '@/lib/utils/cn';
import { formatDate, formatPhone, todayIso } from '@/lib/utils/format';
import { useSessionStore } from '@/features/session/session-store';
import { useMemberRequest } from '@/features/session/use-member-request';
import { showToast } from '@/features/toast/toast-store';
import { useOnce } from '@/features/auth/use-once';
import { EDIT_BIRTHDAY } from '@/features/account-menu/rows';
import { AccountStickyBar, AccountTitle } from '@/components/layout/account-frame';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

type Gender = (typeof genderSchema.options)[number];
/** What the form holds: the member's fields as text, `''` for none. */
type FormValues = { name: string; email: string; dob: string; gender: Gender | '' };
type FieldErrors = Partial<Record<'name' | 'email' | 'dob', string>>;

const toForm = (user: User): FormValues => ({ name: user.name, email: user.email ?? '', dob: user.dob ?? '', gender: user.gender ?? '' });

/**
 * What differs from the saved account, as the PATCH body. A field cannot be emptied (the API has no way to unset an email or a
 * birthday), so an emptied one counts as unchanged; a locked birthday is never sent.
 */
function changesOf(form: FormValues, saved: User): AccountPatch {
  const patch: AccountPatch = {};
  const name = form.name.trim();
  if (name !== saved.name) patch.name = name;
  const email = form.email.trim();
  if (email && email !== (saved.email ?? '')) patch.email = email;
  if (!saved.dobLocked && form.dob && form.dob !== (saved.dob ?? '')) patch.dob = form.dob;
  if (form.gender && form.gender !== saved.gender) patch.gender = form.gender;
  return patch;
}

/**
 * The checks on save: the name's length after trimming when it is being changed (sign-up allows a one-character name, which must not
 * block saving another field), the email's format when one is typed, a birthday being sent not after today (a typed one can be).
 */
function checkForm(form: FormValues, patch: AccountPatch, dict: Dictionary['account'], today: string): FieldErrors {
  const errors: FieldErrors = {};
  const name = patch.name; // trimmed; absent when the saved name stays
  if (name === '') errors.name = dict.errors.nameRequired;
  else if (name !== undefined && (name.length < ACCOUNT_NAME_LENGTH.min || name.length > ACCOUNT_NAME_LENGTH.max)) errors.name = fill(dict.errors.nameLength, ACCOUNT_NAME_LENGTH);
  const email = form.email.trim();
  if (email && !userSchema.shape.email.safeParse(email).success) errors.email = dict.errors.email;
  if (patch.dob && patch.dob > today) errors.dob = dict.errors.dobFuture;
  return errors;
}

const DASH = '—';

function ViewField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 lg:gap-0">
      <dt className="text-body-14 text-neutral-3">{label}</dt>
      <dd className="text-body-16 wrap-break-word text-neutral-1">{value}</dd>
    </div>
  );
}

/**
 * @summary The account info page's body: the member's details read-only with "Chỉnh sửa", and the one edit form (in the card on desktop, its own screen with a sticky bar on a phone); the page is a server read plus this.
 *
 * Desktop `1293:27231` (view), `1293:27490` (editing), `1293:27728` (saved); mobile `1352:25169`, `1352:25245`, `1352:25375`.
 * "Lưu chỉnh sửa" is off until a field differs from the saved account; saving checks the name, email and that a typed birthday is not after today, then PATCHes only what
 * changed, toasts, and replaces the session store's user so the sidebar and the Account Menu show a new name at once. The birthday
 * is the browser's date input, today at the latest, and is locked when the account says `dobLocked`. `edit="birthday"` opens the
 * form with that field focused. Leaving with unsaved changes asks the browser's own confirm. It holds the profile fields only: the
 * password is changed from the Account Menu's "Đổi mật khẩu" pop-up (#430).
 */
export function AccountInfo({ user, dict, genders, edit }: {
  /** The account read; the page holds it as the saved account until a save answers with a newer one. */
  user: User;
  dict: Dictionary['account'];
  /** The gender words, complete profile's (`auth.completeProfile.genders`), so they are written once. */
  genders: Dictionary['auth']['completeProfile']['genders'];
  /** `?edit=birthday`: open in edit with the birthday focused. */
  edit?: typeof EDIT_BIRTHDAY;
}) {
  const setUser = useSessionStore((s) => s.setUser);
  const router = useRouter();
  const pathname = usePathname();
  const { busy, once } = useOnce();
  const request = useMemberRequest(user.id);
  const ids = { name: useId(), phone: useId(), email: useId(), dob: useId(), dobNote: useId(), nameError: useId(), emailError: useId(), dobError: useId(), gender: useId() };
  const [saved, setSaved] = useState(user);
  const [editing, setEditing] = useState(edit !== undefined);
  const [form, setForm] = useState(() => toForm(user));
  const [errors, setErrors] = useState<FieldErrors>({});
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const dobRef = useRef<HTMLInputElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  // `?edit=birthday` focuses the birthday the first time the form opens only; a later opening starts on the name.
  const [focusBirthday, setFocusBirthday] = useState(edit === EDIT_BIRTHDAY);
  const wasEditing = useRef(false);
  const [today] = useState(todayIso);

  const patch = changesOf(form, saved);
  const dirty = Object.keys(patch).length > 0;

  // Leaving the form puts focus back on "Chỉnh sửa", so a keyboard user is not dropped on the page. (Entering it focuses by `autoFocus`.)
  useEffect(() => {
    if (editing) wasEditing.current = true;
    else if (wasEditing.current) editButtonRef.current?.focus();
  }, [editing]);

  // The browser's own confirm when leaving with changes that are not saved.
  useEffect(() => {
    if (!editing || !dirty) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [editing, dirty]);

  const change = (values: Partial<FormValues>) => {
    setForm({ ...form, ...values });
    setErrors(({ name, email, dob }) => ({ name: 'name' in values ? undefined : name, email: 'email' in values ? undefined : email, dob: 'dob' in values ? undefined : dob }));
  };

  // Leaving the form drops `?edit=birthday` from the address, so pressing "Thêm ngay" again is a new address and opens the form again.
  const clearEdit = () => { if (edit !== undefined) router.replace(pathname); };

  function cancel() {
    setFocusBirthday(false);
    setForm(toForm(saved));
    setErrors({});
    setEditing(false);
    clearEdit();
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!dirty) return;
    const found = checkForm(form, patch, dict, today);
    if (found.name || found.email || found.dob) {
      setErrors(found);
      // The first field with an error; `focus()` scrolls it into view too.
      (found.name ? nameRef : found.email ? emailRef : dobRef).current?.focus();
      return;
    }
    const result = await once(() => request<User>('/api/account', { method: 'PATCH', body: patch }));
    if (!result) return;
    if (!result.ok) {
      // Worded from the code, never the API's own (English) text: a taken email and the locked birthday have their line, anything else the general one.
      if (result.error.code === 'conflict' && result.error.field === 'email') {
        setErrors({ email: dict.errors.emailTaken });
        emailRef.current?.focus();
        return;
      }
      showToast('error', result.error.code === 'conflict' && result.error.field === 'dob' ? dict.birthdayLocked : dict.saveFailed);
      return;
    }
    setFocusBirthday(false);
    setSaved(result.data);
    setForm(toForm(result.data));
    setUser(result.data);
    showToast('success', dict.saved);
    setEditing(false);
    clearEdit();
  }

  const title = (
    <AccountTitle>
      {editing ? (
        <>
          {/* One heading, named by the width: the edit screen's title on a phone, the page's own on desktop. */}
          <span className="lg:hidden">{dict.editTitle}</span>
          <span className="max-lg:hidden">{dict.accountInfo}</span>
        </>
      ) : dict.accountInfo}
    </AccountTitle>
  );

  if (!editing) {
    return (
      <div className="flex w-full flex-col gap-4 lg:gap-6">
        {title}
        <section data-arrive aria-label={dict.personalInfo} className="flex flex-col gap-4 rounded-2xl border border-neutral-5 bg-white p-5 lg:gap-6 lg:rounded-3xl lg:p-8">
          <dl className="grid gap-4 lg:grid-cols-3 lg:gap-6">
            <ViewField label={dict.name} value={saved.name || DASH} />
            <ViewField label={dict.phone} value={saved.phone ? formatPhone(saved.phone) : DASH} />
            <ViewField label={dict.email} value={saved.email ?? DASH} />
            <ViewField label={dict.dob} value={saved.dob ? formatDate(saved.dob) : DASH} />
            <ViewField label={dict.gender} value={saved.gender ? genders[saved.gender] : DASH} />
          </dl>
          {/* A pill across the card on a phone, the gold button at its right on desktop (`1352:25220`, `1293:27402`). */}
          <Button
            ref={editButtonRef}
            type="button"
            size="lg"
            className="max-lg:h-12 max-lg:w-full max-lg:bg-transparent max-lg:text-primary-4 max-lg:shadow-none lg:self-end"
            onClick={() => setEditing(true)}
          >
            {dict.edit}
          </Button>
        </section>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4 lg:gap-6">
      {title}
      <form onSubmit={save} noValidate className="flex flex-col gap-4 lg:gap-6 lg:rounded-3xl lg:border lg:border-neutral-5 lg:bg-white lg:p-8">
        {/* Not the whole form: a part that rises carries the fixed bar in it along. */}
        <div data-arrive className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          <Field>
            <FieldLabel htmlFor={ids.name}>{dict.name}</FieldLabel>
            <Input
              id={ids.name}
              ref={nameRef}
              // Opening the form puts the cursor in it (the birthday instead when asked for and it can take it).
              autoFocus={!focusBirthday || saved.dobLocked}
              value={form.name}
              autoComplete="name"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? ids.nameError : undefined}
              onChange={(event) => change({ name: event.target.value })}
            />
            <FieldError live id={ids.nameError}>{errors.name}</FieldError>
          </Field>
          <Field>
            <FieldLabel htmlFor={ids.phone}>{dict.phone}</FieldLabel>
            {/* The phone is the sign-in: locked, the frames' grey field. */}
            <Input id={ids.phone} value={formatPhone(saved.phone)} disabled readOnly className="disabled:bg-neutral-6" />
          </Field>
          <Field>
            <FieldLabel htmlFor={ids.email}>{dict.emailOptional}</FieldLabel>
            <Input
              id={ids.email}
              ref={emailRef}
              type="email"
              autoComplete="email"
              value={form.email}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? ids.emailError : undefined}
              onChange={(event) => change({ email: event.target.value })}
            />
            <FieldError live id={ids.emailError}>{errors.email}</FieldError>
          </Field>
          <Field>
            <FieldLabel htmlFor={ids.dob}>{dict.dob}</FieldLabel>
            <Input
              id={ids.dob}
              ref={dobRef}
              autoFocus={focusBirthday && !saved.dobLocked}
              type="date"
              max={today}
              value={form.dob}
              disabled={saved.dobLocked}
              aria-invalid={errors.dob ? true : undefined}
              aria-describedby={errors.dob ? `${ids.dobError} ${ids.dobNote}` : ids.dobNote}
              onChange={(event) => change({ dob: event.target.value })}
              // The date shown depends on the viewer's clock, so server and browser may differ by a day around midnight.
              suppressHydrationWarning
              // Empty, the browser's own "dd/mm/yyyy" takes the placeholder grey the frames draw.
              className={cn(form.dob ? undefined : 'text-neutral-3', 'disabled:bg-neutral-6')}
            />
            <FieldError live id={ids.dobError}>{errors.dob}</FieldError>
            <FieldDescription id={ids.dobNote}>{saved.dobLocked ? dict.birthdayLocked : dict.birthdayOnce}</FieldDescription>
          </Field>
          <div className="lg:col-span-2">
            <p id={ids.gender} className="mb-3 text-body-12 text-neutral-1 lg:text-body-14">{dict.gender}</p>
            <RadioGroup aria-labelledby={ids.gender} value={form.gender || null} onValueChange={(gender: Gender) => change({ gender })} className="flex gap-8">
              {genderSchema.options.map((gender) => (
                <label key={gender} className="flex items-center gap-2 text-body-14 text-neutral-1 lg:text-body-16">
                  <RadioGroupItem value={gender} />
                  {genders[gender]}
                </label>
              ))}
            </RadioGroup>
          </div>
        </div>

        {/* The frame's sticky bar on a phone; from desktop the same two buttons sit at the right of the card, so there is one set in the page. */}
        <AccountStickyBar className="lg:static lg:z-auto lg:flex lg:h-auto lg:justify-end lg:gap-2 lg:bg-transparent lg:p-0 lg:shadow-none">
          <Button type="button" size="lg" variant="outline" tone="red" onClick={cancel}>{dict.cancel}</Button>
          <Button type="submit" size="lg" disabled={!dirty || busy} className="flex-1 max-lg:h-12 lg:flex-none">{dict.save}</Button>
        </AccountStickyBar>
      </form>
    </div>
  );
}
