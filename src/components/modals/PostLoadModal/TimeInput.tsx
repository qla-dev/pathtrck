import { Clock3 } from 'lucide-react';
import { TextField } from '../AddWarehouseModal/fields';
import { formatTimeMask } from './timeMask';

export const TimeInput = ({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) => (
  <div className="relative">
    <TextField
      value={value}
      onChange={(event) => onChange(formatTimeMask(event.target.value))}
      inputMode="numeric"
      placeholder={placeholder}
      className="pr-10"
    />
    <Clock3 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
  </div>
);
