import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react';
import { ui } from '../../i18n';
import { filterPillClass } from './filterPill';
import type { Language } from '../../types';

export type FilterDropdown<Id extends string = string> = {
  id: Id;
  label: string;
  title: string;
  icon: LucideIcon;
  isActive: boolean;
  content: ReactNode;
  onClear?: () => void;
};

export const filterLabelWithCount = (label: string, count: number) =>
  count ? `${label} (${count})` : label;

type Props = {
  lang: Language;
  pills: FilterDropdown[];
  onClear: () => void;
};

export function FilterDropdownRow({ lang, pills, onClear }: Props) {
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [openPanel, setOpenPanel] = useState<string | null>(null);
  const [anchorLeft, setAnchorLeft] = useState(0);
  const [canScrollPillsLeft, setCanScrollPillsLeft] = useState(false);
  const [canScrollPillsRight, setCanScrollPillsRight] = useState(false);
  const activePill = pills.find(pill => pill.id === openPanel);

  const measure = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    setCanScrollPillsLeft(row.scrollLeft > 1);
    setCanScrollPillsRight(row.scrollLeft + row.clientWidth < row.scrollWidth - 1);
    const trigger = triggerRef.current;
    if (trigger && row.contains(trigger)) {
      setAnchorLeft(Math.max(0, Math.min(trigger.offsetLeft - row.scrollLeft, row.clientWidth - 288)));
    }
  }, []);

  // A selected value can change a pill's width even if the row itself hasn't resized.
  useLayoutEffect(measure, [measure, pills, openPanel]);
  useEffect(() => {
    const observer = new ResizeObserver(measure);
    if (rowRef.current) observer.observe(rowRef.current);
    return () => observer.disconnect();
  }, [measure]);

  useEffect(() => {
    if (!openPanel) return;
    const dismiss = (event: Event) => {
      const target = event.target;
      // Flatpickr mounts its calendar under document.body.
      if (target instanceof Element && !rootRef.current?.contains(target) && !target.closest('.flatpickr-calendar')) {
        setOpenPanel(null);
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      setOpenPanel(null);
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [openPanel]);

  const scrollPillsBy = (amount: number) => {
    setOpenPanel(null);
    rowRef.current?.scrollBy({ left: amount, behavior: 'smooth' });
  };

  return (
    <div className="pointer-events-auto relative h-10 w-full min-w-0" ref={rootRef}>
      <div
        ref={rowRef}
        onScroll={measure}
        className="relative flex h-10 w-full min-w-0 items-center gap-2 overflow-x-auto overflow-y-hidden py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {pills.map(pill => (
          <button
            key={pill.id}
            type="button"
            aria-pressed={pill.id === 'all' ? pill.isActive : undefined}
            aria-expanded={pill.id !== 'all' ? openPanel === pill.id : undefined}
            aria-controls={openPanel === pill.id ? panelId : undefined}
            onClick={event => {
              if (pill.id === 'all') {
                setOpenPanel(null);
                onClear();
                return;
              }
              triggerRef.current = event.currentTarget;
              setOpenPanel(current => current === pill.id ? null : pill.id);
            }}
            className={filterPillClass(pill.isActive)}
          >
            <pill.icon className="h-3.5 w-3.5" />
            {pill.label}
            {pill.id !== 'all' && <ChevronDown className="h-3 w-3 opacity-60" />}
          </button>
        ))}
      </div>
      {canScrollPillsLeft && (
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex w-12 items-center bg-gradient-to-r from-slate-50 to-transparent dark:from-slate-950">
          <button
            type="button"
            onClick={() => scrollPillsBy(-240)}
            aria-label="Scroll filters left"
            className="pointer-events-auto flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition-all hover:text-primary dark:border-slate-700 dark:bg-slate-900"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      )}

      {canScrollPillsRight && (
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 flex w-12 items-center justify-end bg-gradient-to-l from-slate-50 to-transparent dark:from-slate-950">
          <button
            type="button"
            onClick={() => scrollPillsBy(240)}
            aria-label="Scroll filters right"
            className="pointer-events-auto flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition-all hover:text-primary dark:border-slate-700 dark:bg-slate-900"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
      {activePill && (
        <div
          id={panelId}
          role="group"
          aria-label={activePill.title}
          className="absolute top-full z-50 mt-2 w-72 max-w-full rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          style={{ left: anchorLeft }}
        >
          <div className="flex items-center justify-between gap-2 px-1.5 pb-2 pt-1">
            <span className="flex min-w-0 items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <activePill.icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate" title={activePill.title}>{activePill.title}</span>
            </span>
            {activePill.onClear && (
              <button
                type="button"
                onClick={activePill.onClear}
                className="shrink-0 cursor-pointer text-[10px] font-bold text-primary underline"
              >
                {ui(lang, 'tracking.clearAll', 'Clear all')}
              </button>
            )}
          </div>
          {activePill.content}
        </div>
      )}
    </div>
  );
}
