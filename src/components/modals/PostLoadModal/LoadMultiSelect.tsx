import { useLayoutEffect, useId, useRef, useState } from 'react';
import { ChevronDown, Loader2, Search, type LucideIcon } from 'lucide-react';
import { cn } from '../../../lib/cn';
import { FilterOptionList } from '../../ui/FilterOptionList';
import { TextField } from '../AddWarehouseModal/fields';

type Props<Id extends string> = {
  label: string;
  onOpen?: () => void;
  loading?: boolean;
  disabled?: boolean;
  placeholder: string;
  searchLabel: string;
  searchable?: boolean;
  selectedLabel?: string;
  icon: LucideIcon;
  options: { id: Id; label: string; icon?: LucideIcon; disabled?: boolean; title?: string }[];
  selected: Id[];
  onToggle: (id: Id) => void;
};

/** A warehouse-sized field with the same selectable list as the load filters. */
export function LoadMultiSelect<Id extends string>({
  label,
  placeholder,
  searchLabel,
  icon: Icon,
  options,
  searchable = options.length > 8,
  selectedLabel,
  selected,
  onToggle,
  onOpen,
  loading,
  disabled,
}: Props<Id>) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  // Older drafts can carry a value that has since left the catalog. Keep it removable.
  const missing = selected.filter((id) => !options.some((option) => option.id === id));
  const choices = missing.length ? [...options, ...missing.map((id) => ({ id, label: id }))] : options;
  const summary = selected.map((value) => options.find((option) => option.id === value)?.label ?? value).join(', ');
  const needle = query.trim().toLowerCase();
  const visible = needle ? choices.filter((option) => option.label.toLowerCase().includes(needle)) : choices;

  // The native popover handles outside clicks and Escape, including inside a dialog.
  useLayoutEffect(() => {
    if (!open) return;
    const position = () => {
      const anchor = button.current?.getBoundingClientRect();
      if (!anchor || !panel.current) return;
      const below = window.innerHeight - anchor.bottom - 12;
      const above = anchor.top - 12;
      const up = below < 300 && above > below;
      const width = Math.min(window.innerWidth - 16, Math.max(260, anchor.width));
      Object.assign(panel.current.style, {
        width: width + 'px',
        left: Math.max(8, Math.min(anchor.left, window.innerWidth - width - 8)) + 'px',
        top: up ? 'auto' : anchor.bottom + 4 + 'px',
        bottom: up ? window.innerHeight - anchor.top + 4 + 'px' : 'auto',
        maxHeight: Math.min(300, up ? above : below) + 'px',
      });
    };
    position();
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    return () => {
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
    };
  }, [open]);

  return (
    <div
      className="min-w-0"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !panel.current?.matches(':popover-open')) return;
        event.preventDefault();
        event.stopPropagation();
        panel.current.hidePopover();
        button.current?.focus();
      }}
    >
      <button
        ref={button}
        disabled={disabled}
        type="button"
        popoverTarget={id}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={summary || label}
        className="flex h-field w-full cursor-pointer items-center gap-2 rounded-field border border-slate-200 bg-white px-2.5 text-left text-xs font-semibold text-slate-600 outline-none focus:border-primary disabled:cursor-default disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
      >
        <Icon className={cn('h-3.5 w-3.5 shrink-0', selected.length ? 'text-primary' : 'text-slate-400')} />
        <span className={cn('min-w-0 flex-1 truncate', !summary && 'text-slate-400')}>{selectedLabel || summary || placeholder}</span>
        {selected.length > 1 && <span className="text-primary">({selected.length})</span>}
        <ChevronDown className={cn('h-3.5 w-3.5 shrink-0 text-slate-400', open && 'rotate-180')} />
      </button>
      <div
        id={id}
        ref={panel}
        popover="auto"
        aria-label={label}
        onToggle={(event) => {
          const shown = event.currentTarget.matches(':popover-open');
          setOpen(shown);
          if (shown) onOpen?.();
          else setQuery('');
        }}
        className="fixed inset-auto m-0 overflow-hidden [&:popover-open]:flex [&:popover-open]:flex-col [&_[role=listbox]]:max-h-none [&_[role=option]_span]:whitespace-normal rounded-field border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
      >
        {open && (
          <>
            {searchable && (
              <div className="mb-1 shrink-0">
                <TextField
                  icon={Search}
                  aria-label={searchLabel}
                  placeholder={searchLabel}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
            )}
            {loading && <Loader2 className="mx-auto my-2 size-4 shrink-0 animate-spin text-primary" />}
            <FilterOptionList label={label} options={visible} selectedIds={selected} onToggle={onToggle} fallbackIcon={Icon} />
            {!loading && !visible.length && <p className="p-3 text-center text-xs text-slate-500">—</p>}
          </>
        )}
      </div>
    </div>
  );
}
