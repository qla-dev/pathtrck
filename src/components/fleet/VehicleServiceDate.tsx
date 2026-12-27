import { X } from 'lucide-react';
import type { Language } from '../../types';
import { Button } from '../ui/Button';
import { WorkforceDateField } from '../views/workforce/WorkforceDateField';

export function VehicleServiceDate({ value, onChange, label, clearLabel, lang, disabled }: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  clearLabel: string;
  lang: Language;
  disabled?: boolean;
}) {
  const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '';
  return (
    <div className="flex min-w-0 items-end gap-2">
      <div className="min-w-0 flex-1">
        <WorkforceDateField lang={lang} label={label} value={isoDate} onChange={onChange}
          placeholder={!isoDate && value ? value : '—'} disabled={disabled} />
      </div>
      <Button type="button" size="icon" variant="outline" className="rounded-field"
        aria-label={`${clearLabel} ${label}`} onClick={() => onChange('')} disabled={disabled || !value}>
        <X className="size-4" />
      </Button>
    </div>
  );
}
