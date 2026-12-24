import { useMemo, useRef } from 'react';
import { CalendarDays, Clock3 } from 'lucide-react';
import Flatpickr from 'react-flatpickr';
import monthSelect from 'flatpickr/dist/plugins/monthSelect';
import type { Options } from 'flatpickr/dist/types/options';
import 'flatpickr/dist/flatpickr.min.css';
import 'flatpickr/dist/plugins/monthSelect/style.css';
import { flatpickrI18n } from '../../../i18n';
import type { Language } from '../../../types';
import { Label, TextField } from '../../modals/AddWarehouseModal/fields';

export function WorkforceDateField({ label, value, onChange, lang, mode = 'date', min, max, required, disabled }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  lang: Language;
  mode?: 'date' | 'datetime' | 'time' | 'month';
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const change = useRef(onChange);
  change.current = onChange;
  const options = useMemo<Partial<Options>>(() => {
    const display = lang === 'en' ? 'd M Y' : 'd.m.Y';
    const formats = {
      date: ['Y-m-d', display],
      datetime: ['Y-m-d\\TH:i', `${display} H:i`],
      time: ['H:i', 'H:i'],
      month: ['Y-m', 'F Y'],
    };
    const [dateFormat, altFormat] = formats[mode];
    let reposition: (() => void) | undefined;
    const stopPositioning = () => {
      if (!reposition) return;
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
      reposition = undefined;
    };
    return {
      dateFormat, altFormat, minDate: min || undefined, maxDate: max || undefined,
      altInput: mode !== 'time', altInputClass: 'h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white',
      enableTime: mode === 'time' || mode === 'datetime',
      noCalendar: mode === 'time', time_24hr: true, minuteIncrement: 1,
      disableMobile: true, static: true, locale: flatpickrI18n(lang),
      plugins: mode === 'month' ? [monthSelect({ dateFormat, altFormat })] : [],
      onReady: (_, __, picker) => {
        const input = picker.altInput ?? picker.input;
        input.setAttribute('aria-label', label);
        if (required) input.setAttribute('aria-required', 'true');
        if (input.closest('dialog')) picker.calendarContainer.setAttribute('popover', 'manual');
      },
      onOpen: (_, __, picker) => {
        const calendar = picker.calendarContainer;
        if (!calendar.hasAttribute('popover')) return;
        calendar.showPopover();
        stopPositioning();
        reposition = () => {
          const input = (picker.altInput ?? picker.input).getBoundingClientRect();
          const gap = 6;
          calendar.style.width = '';
          const width = Math.min(calendar.offsetWidth, window.innerWidth - 2 * gap);
          const height = calendar.offsetHeight;
          const left = Math.min(input.left, window.innerWidth - width - gap);
          const top = input.bottom + height + gap < window.innerHeight ? input.bottom + gap : input.top - height - gap;
          Object.assign(calendar.style, {
            position: 'fixed', inset: 'auto', margin: '0', width: `${width}px`,
            left: `${Math.max(gap, left)}px`, top: `${Math.max(gap, top)}px`,
          });
        };
        reposition();
        window.addEventListener('resize', reposition);
        window.addEventListener('scroll', reposition, true);
      },
      onClose: (_, __, picker) => {
        stopPositioning();
        if (picker.calendarContainer.matches(':popover-open')) picker.calendarContainer.hidePopover();
      },
      onDestroy: stopPositioning,
      onChange: (_, next) => change.current(next),
    };
  }, [lang, mode, min, max, label, required]);

  return (
    <div className="min-w-0 [&_.flatpickr-wrapper]:block">
      <Label required={required}>{label}</Label>
      <Flatpickr value={value} options={options} disabled={disabled}
        render={({ defaultValue, ...input }, ref) => (
          <TextField {...input} ref={ref} defaultValue={defaultValue} icon={mode === 'time' ? Clock3 : CalendarDays}
            aria-label={label} className="cursor-pointer" />
        )} />
    </div>
  );
}
