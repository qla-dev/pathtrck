import { useEffect, useRef } from 'react';
import { CalendarDays, X } from 'lucide-react';
import flatpickr from 'flatpickr';
import monthSelect from 'flatpickr/dist/plugins/monthSelect';
import type { Instance } from 'flatpickr/dist/types/instance';
import 'flatpickr/dist/flatpickr.min.css';
import 'flatpickr/dist/plugins/monthSelect/style.css';
import { flatpickrI18n } from '../../../i18n';
import type { Language } from '../../../types';
import { Label, TextField } from '../../modals/AddWarehouseModal/fields';
import { Button } from '../../ui/Button';

export function WorkforceDateField({ label, value, onChange, lang, mode = 'date', min, max, required, disabled, placeholder, clearLabel }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  lang: Language;
  mode?: 'date' | 'datetime' | 'month';
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  clearLabel?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<Instance | null>(null);
  const field = useRef({ value, onChange });
  field.current = { value, onChange };
  const display = lang === 'en' ? 'd M Y' : 'd.m.Y';
  const [valueFormat, displayFormat] = {
    date: ['Y-m-d', display],
    datetime: ['Y-m-d\\TH:i', `${display} H:i`],
    month: ['Y-m', 'F Y'],
  }[mode];

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    const dialog = input.closest('dialog');
    const position = ({ calendarContainer: calendar }: Instance) => {
      const bounds = input.getBoundingClientRect();
      const gap = 6;
      calendar.style.width = '';
      const width = Math.min(calendar.offsetWidth, window.innerWidth - 2 * gap);
      const height = calendar.offsetHeight;
      const top = bounds.bottom + height + gap < window.innerHeight ? bounds.bottom + gap : bounds.top - height - gap;
      Object.assign(calendar.style, {
        position: 'fixed', inset: 'auto', margin: '0', width: `${width}px`,
        left: `${Math.max(gap, Math.min(bounds.left, window.innerWidth - width - gap))}px`,
        top: `${Math.max(gap, top)}px`,
      });
    };
    let reposition: (() => void) | undefined;
    const stopPositioning = () => {
      if (!reposition) return;
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
      reposition = undefined;
    };
    // Flatpickr owns the calendar and formats the existing input. The form keeps the API format separately.
    const picker = flatpickr(input, {
      dateFormat: displayFormat,
      defaultDate: field.current.value ? flatpickr.parseDate(field.current.value, valueFormat) : undefined,
      minDate: min ? flatpickr.parseDate(min, valueFormat) : undefined,
      maxDate: max ? flatpickr.parseDate(max, valueFormat) : undefined,
      enableTime: mode === 'datetime', time_24hr: true, minuteIncrement: 1,
      disableMobile: true, locale: flatpickrI18n(lang),
      ...(dialog && { appendTo: dialog, position }),
      plugins: mode === 'month' ? [monthSelect({ dateFormat: displayFormat })] : [],
      onReady: (_, __, picker) => {
        if (!dialog) return;
        picker.calendarContainer.setAttribute('popover', 'manual');
        // The popover's default auto overflow adds scrollbars around the calendar arrows.
        picker.calendarContainer.style.overflow = 'visible';
      },
      onOpen: (_, __, picker) => {
        if (!dialog) return;
        picker.calendarContainer.showPopover();
        stopPositioning();
        reposition = () => position(picker);
        window.addEventListener('resize', reposition);
        window.addEventListener('scroll', reposition, true);
      },
      onClose: (_, __, picker) => {
        stopPositioning();
        if (picker.calendarContainer.matches(':popover-open')) picker.calendarContainer.hidePopover();
      },
      onChange: ([date], __, picker) => field.current.onChange(date ? picker.formatDate(date, valueFormat) : ''),
    });
    pickerRef.current = picker;
    return () => {
      stopPositioning();
      picker.destroy();
      pickerRef.current = null;
    };
  }, [lang, displayFormat, mode, valueFormat, min, max]);

  useEffect(() => {
    const picker = pickerRef.current;
    if (!picker) return;
    const [selected] = picker.selectedDates;
    if (value !== (selected ? picker.formatDate(selected, valueFormat) : '')) {
      picker.setDate(value, false, valueFormat);
    }
  }, [lang, displayFormat, mode, valueFormat, min, max, value]);

  const clearable = clearLabel && !required;
  return (
    <div className="relative min-w-0">
      <Label required={required}>{label}</Label>
      <TextField ref={inputRef} icon={CalendarDays}
        aria-label={label} aria-required={required} disabled={disabled} placeholder={placeholder}
        className={clearable ? 'cursor-pointer pr-10' : 'cursor-pointer'} />
      {clearable && value && !disabled && (
        <Button type="button" variant="ghost" size="icon" aria-label={clearLabel} title={clearLabel}
          className="absolute bottom-0 right-1 h-field text-slate-500" onClick={() => onChange('')}>
          <X className="size-4" />
        </Button>
      )}
    </div>
  );
}
