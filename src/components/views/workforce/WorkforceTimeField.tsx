import { useId } from 'react';
import { Clock3, Timer } from 'lucide-react';
import { ui } from '../../../i18n';
import type { Language } from '../../../types';
import { Label } from '../../modals/AddWarehouseModal/fields';
import { IconSelect } from '../../ui/IconSelect';

const hours = Array.from({ length: 24 }, (_, hour) => {
  const value = String(hour).padStart(2, '0');
  return { value, label: value, icon: Clock3 };
});
const minutes = Array.from({ length: 60 }, (_, minute) => {
  const value = String(minute).padStart(2, '0');
  return { value, label: value, icon: Timer };
});
const labels = {
  en: ['Hours', 'Minutes'],
  de: ['Stunden', 'Minuten'],
  bs: ['Sati', 'Minute'],
  hr: ['Sati', 'Minute'],
  sr: ['Sati', 'Minuti'],
};

export function WorkforceTimeField({ label, lang, value, onChange, required }: {
  label: string;
  lang: Language;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  const labelId = useId();
  const [hour = '', minute = ''] = value.split(':');
  const [hourLabel, minuteLabel] = labels[lang as keyof typeof labels] ?? labels.en;
  const searchPlaceholder = ui(lang, 'workforce.common.search', 'Search');
  const noResults = ui(lang, 'workforce.common.noOptions', 'No options found');

  return (
    <div className="min-w-0" role="group" aria-labelledby={labelId}>
      <div id={labelId}><Label required={required}>{label}</Label></div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5">
        <IconSelect value={hour} onChange={next => onChange(`${next}:${minute || '00'}`)}
          options={hours} icon={Clock3} placeholder={hourLabel} ariaLabel={`${label} · ${hourLabel}`}
          searchable searchPlaceholder={searchPlaceholder} noResults={noResults} />
        <span className="text-xs font-semibold text-slate-400" aria-hidden="true">:</span>
        <IconSelect value={minute} onChange={next => onChange(`${hour || '00'}:${next}`)}
          options={minutes} icon={Timer} placeholder={minuteLabel} ariaLabel={`${label} · ${minuteLabel}`}
          searchable searchPlaceholder={searchPlaceholder} noResults={noResults} />
      </div>
    </div>
  );
}
