import { Check, Layers, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

/** Vertical option list used inside every filter dropdown. */
export const FilterOptionList = <Id extends string,>({
  id,
  label,
  options,
  multiple = true,
  selectedIds,
  onToggle,
  fallbackIcon: FallbackIcon = Layers,
}: {
  id?: string;
  label?: string;
  options: readonly { id: Id; label: ReactNode; icon?: LucideIcon; disabled?: boolean; depth?: number; title?: string }[];
  multiple?: boolean;
  selectedIds: Id[];
  onToggle: (id: Id) => void;
  fallbackIcon?: LucideIcon;
}) => (
  <div id={id} role="listbox" aria-label={label} aria-multiselectable={multiple} className="max-h-64 space-y-0.5 overflow-y-auto">
    {options.map((option) => {
      const isSelected = selectedIds.includes(option.id);
      const Icon = option.icon || FallbackIcon;
      return (
        <button
          key={option.id}
          type="button"
          role="option"
          aria-selected={isSelected}
          disabled={option.disabled}
          title={option.title}
          style={option.depth ? { paddingLeft: 10 + option.depth * 12 } : undefined}
          onClick={() => onToggle(option.id)}
          className={cn(
            'flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors',
            isSelected ? 'bg-primary/10 text-primary' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
            option.disabled && 'cursor-not-allowed',
            option.disabled && !isSelected && 'bg-slate-50 text-slate-400 dark:bg-slate-800/30 dark:text-slate-500'
          )}
        >
          <Icon className={cn('h-3.5 w-3.5 shrink-0', isSelected ? 'text-primary' : 'text-slate-400')} />
          <span className={cn('min-w-0 flex-1', typeof option.label === 'string' && 'truncate')}>{option.label}</span>
          {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
        </button>
      );
    })}
  </div>
);
