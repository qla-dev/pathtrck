import { TextField } from '../AddWarehouseModal/fields';
import Flatpickr from 'react-flatpickr';
import { CalendarDays } from 'lucide-react';
import { Language } from '../../../types';
import { flatpickrI18n } from '../../../i18n';

export const DateInput = ({
  value,
  onChange,
  placeholder,
  lang,
  inDialog = false,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  lang: Language;
  inDialog?: boolean;
  ariaLabel?: string;
}) => (
  <div className={inDialog ? 'w-full [&_.flatpickr-wrapper]:w-full [&_svg]:z-[1]' : 'w-full'}>
    <Flatpickr
      value={value}
      options={{
        dateFormat: 'd.m.Y',
        locale: flatpickrI18n(lang),
        allowInput: true,
        // A native dialog makes a calendar appended to document.body inert.
        static: inDialog,
        disableMobile: inDialog,
      }}
      onChange={(_, dateStr) => onChange(dateStr)}
      render={(_, ref) => (
        <TextField
          {...{ ref }}
          icon={CalendarDays}
          aria-label={ariaLabel}
          value={value}
          onChange={() => undefined}
          placeholder={placeholder}
          className="cursor-pointer"
        />
      )}
    />
  </div>
);
