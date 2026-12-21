import { Check, Layers, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';

/** Vertical option list used inside every filter dropdown. */
export const FilterOptionList = <Id extends string,>({
  options,
  multiple = true,
  selectedIds,
  onToggle,
  fallbackIcon: FallbackIcon = Layers,
}: {
  options: readonly { id: Id; label: string; icon?: LucideIcon }[];
  multiple?: boolean;
  selectedIds: Id[];
  onToggle: (id: Id) => void;
  fallbackIcon?: LucideIcon;
}) => (
  <div role="listbox" aria-multiselectable={multiple} className="max-h-64 space-y-0.5 overflow-y-auto">
    {options.map((option) => {
      const isSelected = selectedIds.includes(option.id);
      const Icon = option.icon || FallbackIcon;
      return (
        <button
          key={option.id}
          type="button"
          role="option"
          aria-selected={isSelected}
          onClick={() => onToggle(option.id)}
          className={cn(
            'flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors',
            isSelected ? 'bg-primary/10 text-primary' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          )}
        >
          <Icon className={cn('h-3.5 w-3.5 shrink-0', isSelected ? 'text-primary' : 'text-slate-400')} />
          <span className="min-w-0 flex-1 truncate">{option.label}</span>
          {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
        </button>
      );
    })}
  </div>
);
