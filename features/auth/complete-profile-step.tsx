'use client';
import { useId, useState } from 'react';
import { apiRequest } from '@/lib/api/client';
import type { AccountPatch } from '@/lib/api/schemas/account';
import { genderSchema, type User } from '@/lib/api/schemas/auth';
import { defaultRxPowers } from '@/lib/api/schemas/rx';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { todayIso } from '@/lib/utils/format';
import { Button } from '@/components/ui/button';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSessionStore } from '@/features/session/session-store';
import { useAuthStore } from './auth-store';
import { greetingName } from './step-parts';
import { useOnce } from './use-once';

type Dict = Dictionary['auth'];

type Gender = (typeof genderSchema.options)[number];

/** The dropdowns' options, "0.00" to "10.00", in order. A list, not a record: a record would put "1" before "0.25". */
const POWERS = defaultRxPowers().map((p) => ({ value: String(p), label: p.toFixed(2) }));

type ProfileValues = { dob: string; gender: Gender; left: number; right: number };
const START: ProfileValues = { dob: '', gender: 'female', left: 0, right: 0 };

/** What "Hoàn tất" saves: the gender on screen, the birthday when given, and the powers once moved off 0.00. */
function patchOf({ dob, gender, left, right }: ProfileValues): AccountPatch {
  return {
    gender,
    ...(dob && { dob }),
    // 0.00 in both eyes is where the dropdowns start, not an answer: saved, it would narrow every collection to plano.
    ...((left || right) && { defaultRx: { left: -left || 0, right: -right || 0 } }),
  };
}

/**
 * @summary The pop-up's complete-profile step, shown once straight after a sign-up code; nothing outside the pop-up opens it.
 *
 * Complete profile (frames 1196:24767 desktop, 1430:29379 mobile): the birthday as the browser's
 * own date input, gender with Nữ picked, and a power per eye from the Default Rx range. "Hoàn tất"
 * is off until a value changes and saves through the account update; "Bỏ qua" saves nothing.
 * Both go on to welcome. X closes quietly (designer gap 9).
 */
export function CompleteProfileStep({ dict }: { dict: Dict }) {
  const t = dict.completeProfile;
  const user = useSessionStore((s) => s.user);
  const setUser = useSessionStore((s) => s.setUser);
  const go = useAuthStore((s) => s.go);
  const [values, setValues] = useState(START);
  const [failed, setFailed] = useState(false);
  const [today] = useState(todayIso);
  const { busy, once } = useOnce();
  const ids = { rx: useId(), left: useId(), right: useId(), dob: useId(), gender: useId(), error: useId() };

  const changed = (Object.keys(START) as (keyof ProfileValues)[]).some((key) => values[key] !== START[key]);
  const edit = (change: Partial<ProfileValues>) => {
    setValues({ ...values, ...change });
    setFailed(false);
  };

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!changed) return;
    const result = await once(() => apiRequest<User>('/api/account', { method: 'PATCH', body: patchOf(values) }));
    if (!result) return;
    if (!result.ok) return setFailed(true);
    setUser(result.data);
    go('welcome');
  }

  if (!user) return null;
  const eye = (side: 'left' | 'right') => (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5 lg:gap-2">
      <Label id={ids[side]}>{side === 'left' ? t.leftEye : t.rightEye}</Label>
      <Select items={POWERS} value={String(values[side])} onValueChange={(v) => v !== null && edit({ [side]: Number(v) })}>
        <SelectTrigger aria-labelledby={ids[side]} className="w-full tabular-nums">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {POWERS.map(({ value, label }) => (
            <SelectItem key={value} value={value} className="tabular-nums">{label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 lg:gap-6">
      <DialogHeader className="lg:gap-3">
        {/* The frames wrap the greeting line by line, not balanced as headings are by default. */}
        <DialogTitle className="text-title-24 text-wrap text-neutral-1 lg:text-title-32">{fill(t.title, { name: greetingName(user) })}</DialogTitle>
        <DialogDescription>{t.subtitle}</DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-5 lg:gap-6">
        <Field>
          <FieldLabel htmlFor={ids.dob}>{t.dob}</FieldLabel>
          <Input
            id={ids.dob}
            type="date"
            // A birthday after today is refused by the API, failing the whole step: the picker stops at today, as account info's does.
            max={today}
            value={values.dob}
            onChange={(event) => edit({ dob: event.target.value })}
            // Empty, the browser's own "dd/mm/yyyy" takes the placeholder grey the frames draw.
            className={values.dob ? undefined : 'text-neutral-3'}
          />
        </Field>

        <div>
          <p id={ids.gender} className="mb-3 text-body-14 text-neutral-1 lg:text-body-16">{t.gender}</p>
          <RadioGroup aria-labelledby={ids.gender} value={values.gender} onValueChange={(gender) => edit({ gender })} className="flex gap-8">
            {genderSchema.options.map((gender) => (
              <label key={gender} className="flex items-center gap-2 text-body-14 text-neutral-1 lg:text-body-16">
                <RadioGroupItem value={gender} />
                {t.genders[gender]}
              </label>
            ))}
          </RadioGroup>
        </div>

        <div role="group" aria-labelledby={ids.rx} className="flex flex-col gap-3">
          <p id={ids.rx} className="text-body-14 text-neutral-1 lg:text-body-16">{t.rx}</p>
          <div className="flex gap-3 lg:gap-2">
            {eye('left')}
            {eye('right')}
          </div>
        </div>
      </div>

      <FieldError live id={ids.error}>{failed ? t.failed : null}</FieldError>

      <div className="flex gap-3 lg:gap-4">
        <Button type="button" variant="outline" size="lg" className="flex-1 lg:flex-none" onClick={() => go('welcome')}>
          {t.skip}
        </Button>
        <Button type="submit" size="lg" disabled={!changed || busy} aria-describedby={failed ? ids.error : undefined} className="flex-1">
          {t.submit}
        </Button>
      </div>
    </form>
  );
}
