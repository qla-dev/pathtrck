import { ChevronDown, Check, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ComponentType, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';

import { cn } from '../../lib/cn';

type SelectIcon = ComponentType<{ className?: string }>;

export type IconSelectOption = {
  value: string;
  label: string;
  icon: SelectIcon;
  logoUrl?: string;
  toneClass?: string;
};

/** A logo when there is one, the icon only when there is not or it fails to load - never both stacked. */
const OptionGraphic = ({ option, selected }: { option: IconSelectOption; selected: boolean }) => {
  const [logoFailed, setLogoFailed] = useState(false);
  const OptionIcon = option.icon;
  return (
    <span className="flex h-4 w-4 shrink-0 items-center justify-center">
      {option.logoUrl && !logoFailed
        ? <img src={option.logoUrl} alt="" className="h-4 w-4 object-contain" onError={() => setLogoFailed(true)} />
        : <OptionIcon className={cn('h-3.5 w-3.5', option.toneClass || (selected ? 'text-primary' : undefined))} />}
    </span>
  );
};

type IconSelectProps = {
  value: string;
  onChange: (value: string) => void;
  options: IconSelectOption[];
  placeholder: string;
  icon: SelectIcon;
  ariaLabel?: string;
  className?: string;
  disabled?: boolean;
  embedded?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  noResults?: string;
};

export const IconSelect = ({ value, onChange, options, placeholder, icon: FieldIcon, ariaLabel, className, disabled = false, embedded = false, searchable = false, searchPlaceholder = 'Search...', noResults = 'No options found.' }: IconSelectProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [panelPosition, setPanelPosition] = useState<{ left: number; width: number; top?: number; bottom?: number; maxHeight: number } | null>(null);
  const selectedIndex = options.findIndex((option) => option.value === value);
  const [highlightedIndex, setHighlightedIndex] = useState(Math.max(0, selectedIndex));
  const selected = selectedIndex >= 0 ? options[selectedIndex] : null;
  const filteredOptions = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return searchable && needle ? options.filter((option) => option.label.toLowerCase().includes(needle)) : options;
  }, [options, query, searchable]);

  const panelReady = open && panelPosition !== null;
  useEffect(() => {
    if (!panelReady) return;
    // A body portal is inert behind a modal dialog. Keep the panel in the dialog's
    // DOM subtree and promote it above its scrolling/animated container.
    const panel = panelRef.current;
    panel?.showPopover();
    searchRef.current?.focus({ preventScroll: true });
    return () => {
      if (panel?.matches(':popover-open')) panel.hidePopover();
    };
  }, [panelReady]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !panelRef.current?.contains(target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const place = () => {
      const rect = rootRef.current?.getBoundingClientRect();
      if (!rect) return;
      const gap = 4;
      const viewportPadding = 8;
      const width = embedded ? Math.min(Math.max(rect.width, 260), window.innerWidth - 2 * viewportPadding) : rect.width;
      const spaceBelow = window.innerHeight - rect.bottom - gap - viewportPadding;
      const spaceAbove = rect.top - gap - viewportPadding;
      const placeAbove = spaceBelow < 180 && spaceAbove > spaceBelow;
      setPanelPosition({
        left: Math.max(viewportPadding, Math.min(rect.left, window.innerWidth - width - viewportPadding)),
        width,
        maxHeight: Math.max(120, Math.min(240, placeAbove ? spaceAbove : spaceBelow)),
        ...(placeAbove ? { bottom: window.innerHeight - rect.top + gap } : { top: rect.bottom + gap }),
      });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, embedded]);

  useEffect(() => {
    if (open) setHighlightedIndex(Math.max(0, selectedIndex));
  }, [open, selectedIndex]);

  const choose = (nextValue: string) => {
    if (disabled) return;
    if (panelRef.current?.contains(document.activeElement)) rootRef.current?.querySelector('button')?.focus();
    onChange(nextValue);
    setOpen(false);
    setQuery('');
  };

  const optionGraphic = (option: IconSelectOption, selectedGraphic = false) => (
    <OptionGraphic key={option.logoUrl || option.value} option={option} selected={selectedGraphic} />
  );

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement | HTMLInputElement>) => {
    if (event.key === 'Escape') {
      if (open) {
        event.preventDefault();
        event.stopPropagation();
        rootRef.current?.querySelector('button')?.focus();
      }
      setOpen(false);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      if (filteredOptions.length) setHighlightedIndex((current) => (current + direction + filteredOptions.length) % filteredOptions.length);
      return;
    }
    if ((event.key === 'Enter' || (event.key === ' ' && event.currentTarget instanceof HTMLButtonElement)) && open) {
      event.preventDefault();
      const option = filteredOptions[highlightedIndex];
      if (option) choose(option.value);
    }
  };

  return (
    <div ref={rootRef} className={cn('relative min-w-0', className)}>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel || placeholder}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => { if (!disabled) setOpen((current) => !current); }}
        onKeyDown={onKeyDown}
        className={cn('flex w-full cursor-pointer items-center rounded-field text-left text-xs font-semibold text-slate-600 outline-none disabled:cursor-wait disabled:opacity-60 dark:text-slate-200',
          embedded ? 'h-7 gap-1 hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/30'
            : 'h-field gap-2 border border-slate-200 bg-white px-2.5 focus:border-primary dark:border-slate-700 dark:bg-slate-950')}
      >
        {!embedded && (selected ? optionGraphic(selected, true) : <FieldIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />)}
        <span className={cn('min-w-0 flex-1 truncate', !selected && 'text-slate-400')}>{selected?.label || placeholder}</span>
        <ChevronDown className={cn('h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform', open && 'rotate-180')} />
      </button>
      {open && panelPosition && createPortal(
        <div ref={panelRef} popover="manual" role="listbox" onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setOpen(false);}}} style={panelPosition} className="fixed inset-auto m-0 z-[320] flex-col overflow-hidden rounded-field border border-slate-200 bg-white shadow-xl open:flex dark:border-slate-700 dark:bg-slate-900">
          {searchable && (
            <div className="shrink-0 px-1.5 pb-1 pt-1.5">
              <div className="flex items-center gap-2 rounded-field border border-slate-200 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-950">
                <Search className="h-3.5 w-3.5 text-slate-400" />
                <input ref={searchRef} value={query} onKeyDown={onKeyDown}
                  onChange={event => { setQuery(event.target.value); setHighlightedIndex(0); }}
                  placeholder={searchPlaceholder} aria-label={searchPlaceholder}
                  className="h-9 min-w-0 flex-1 bg-transparent text-xs outline-none dark:text-white" />
              </div>
            </div>
          )}
          <div className={cn('min-h-0 overflow-y-auto px-1.5 pb-1.5', !searchable && 'pt-1.5')}>
            {filteredOptions.map((option, index) => (
              <button
                type="button"
                role="option"
                aria-selected={option.value === value}
                key={`${option.value}-${index}`}
                onMouseEnter={() => setHighlightedIndex(index)}
                onClick={() => choose(option.value)}
                className={cn(
                  'flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-slate-700 dark:text-slate-200',
                  highlightedIndex === index ? 'bg-slate-100 dark:bg-slate-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800/70',
                  option.value === value && 'text-primary'
                )}
              >
                {optionGraphic(option)}
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                {option.value === value && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            ))}
            {filteredOptions.length === 0 && <p className="px-3 py-6 text-center text-xs text-slate-500">{noResults}</p>}
          </div>
        </div>,
        rootRef.current?.closest('dialog') ?? document.body,
      )}
    </div>
  );
};
