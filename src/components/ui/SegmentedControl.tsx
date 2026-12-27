import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';

type Props<T extends string> = {
  value: T | null;
  onChange: (value: T) => void;
  label: string;
  options: { value: T; label: string; icon?: LucideIcon }[];
  wrap?: boolean;
  iconOnly?: boolean;
};

export function SegmentedControl<T extends string>({ value, onChange, label, options, wrap = false, iconOnly }: Props<T>) {
  return (
    <div role="group" aria-label={label} className={cn(
      'inline-flex min-h-7 min-w-0 max-w-full items-center gap-0.5 rounded-lg border border-slate-200 p-px dark:border-slate-800',
      wrap ? 'flex-wrap' : 'overflow-x-auto',
    )}>
      {options.map(({ value: option, label: text, icon: Icon }) => (
        <button key={option} type="button" aria-pressed={value === option} onClick={() => onChange(option)}
          title={text} aria-label={text}
          className={cn(
            'inline-flex h-6 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-bold transition-all active:scale-95',
            iconOnly && Icon ? 'w-6' : 'px-2',
            value === option ? 'bg-primary text-white' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
          )}>
          {Icon && <Icon className="h-4 w-4" />}
          {(!iconOnly || !Icon) && text}
        </button>
      ))}
    </div>
  );
}
