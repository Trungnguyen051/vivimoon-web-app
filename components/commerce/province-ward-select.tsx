'use client';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { cn } from '@/lib/utils/cn';

export interface ProvinceWardSelectProps {
  province: string;
  ward: string;
  onProvinceChange: (province: string) => void;
  onWardChange: (ward: string) => void;
  provinces: string[];
  wards: string[];
  provincesLoading?: boolean;
  wardsLoading?: boolean;
  /** The locations read failed: one notice under the selects, with "Thử lại". */
  failed?: boolean;
  onRetry?: () => void;
  errors?: { province?: string; ward?: string };
  dict: Dictionary;
  /** Id prefix, so two forms on a page keep their labels apart. */
  idPrefix?: string;
  className?: string;
  /** The address pop-up's phone frames: the two selects one under the other. */
  stacked?: boolean;
  /** Whether a phone writes " *" after the labels; desktop never does. */
  marks?: boolean;
  /** Where a frame words the province placeholder differently. */
  provincePlaceholder?: string;
}

function names(list: string[]) {
  return Object.fromEntries(list.map((n) => [n, n]));
}

/**
 * The Tỉnh/Thành phố and Phường/Xã pair, drawn from props (the read sits in `useLocations`).
 * The ward is disabled until a province is picked and cleared when the province changes.
 */
export function ProvinceWardSelect({
  province, ward, onProvinceChange, onWardChange, provinces, wards,
  provincesLoading = false, wardsLoading = false, failed = false, onRetry, errors = {}, dict,
  idPrefix = '', className, stacked = false, marks = true, provincePlaceholder,
}: ProvinceWardSelectProps) {
  const t = dict.checkout;
  const one = (
    field: 'province' | 'ward', value: string, list: string[], disabled: boolean, placeholder: string,
    onChange: (v: string) => void, extra?: string,
  ) => {
    const id = `${idPrefix}${field}`;
    const error = errors[field];
    return (
      <Field data-invalid={Boolean(error) || undefined} className={cn('gap-2', extra)}>
        <FieldLabel htmlFor={id} className={cn(marks && "after:-ml-1.5 after:content-['*'] lg:after:content-none")}>{t[field]}</FieldLabel>
        <Select
          value={value || null}
          onValueChange={(v) => { if (v !== null) onChange(v); }}
          items={names(list)}
          disabled={disabled}
        >
          <SelectTrigger
            id={id} className="w-full" aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
          >
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {list.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}
          </SelectContent>
        </Select>
        {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
      </Field>
    );
  };
  return (
    <div data-slot="place" className={className}>
      <div className={cn('grid grid-cols-2 gap-4', stacked && 'max-lg:grid-cols-1')}>
        {one('province', province, provinces, provincesLoading || failed, provincePlaceholder ?? t.locations.selectProvince, (p) => {
          if (p === province) return;
          onProvinceChange(p);
          onWardChange('');
        })}
        {one('ward', ward, wards, !province || wardsLoading || failed, t.locations.selectWard, onWardChange)}
      </div>
      {failed ? (
        <p role="alert" className="mt-2 flex items-center gap-2 text-sm text-destructive">
          {t.locations.loadFailed}
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>{t.locations.retry}</Button>
        </p>
      ) : null}
    </div>
  );
}
