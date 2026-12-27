import type { ReactNode } from 'react';
import { Filter, Search, Trash2, X } from 'lucide-react';
import { ui } from '../../i18n';
import { cn } from '../../lib/cn';
import type { Language } from '../../types';
import { Card } from '../ui/Card';
import { HeaderButton } from '../ui/HeaderButton';
import { TextField } from '../modals/AddWarehouseModal/fields';

type Props = {
  lang: Language;
  query: string;
  setQuery: (value: string) => void;
  placeholder: string;
  filtersOpen: boolean;
  toggleFilters: () => void;
  activeFilters: { key: string; label: string; clear: () => void }[];
  clearFilters: () => void;
  layoutControls: ReactNode;
  isMap?: boolean;
};

export function TrackingToolbar({
  lang, query, setQuery, placeholder, filtersOpen, toggleFilters, activeFilters, clearFilters, layoutControls, isMap = false,
}: Props) {
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const filterLabel = filtersOpen ? u('tracking.hideFilters', 'Hide filters') : u('tracking.showFilters', 'Show filters');
  const clearLabel = u('tracking.clearFilters', 'Clear filters');
  const filterSummaryClass = 'h-7 min-w-0 items-center gap-1.5 rounded-lg bg-slate-50 px-2 text-[10px] dark:bg-slate-950/60 @min-[55rem]:ml-auto';
  return (
    <Card
      contentClassName="p-0"
      className={cn(
        'overflow-visible shadow-none',
        isMap && 'pointer-events-auto border-white/60 bg-white/25 shadow-md shadow-slate-900/10 backdrop-blur-md dark:border-white/10 dark:bg-slate-900/25',
      )}
    >
      <div className="@container flex flex-wrap items-center gap-3 p-3">
        <div className="relative min-w-44 flex-1 sm:max-w-80">
          <TextField icon={Search} value={query} onChange={event => setQuery(event.target.value)}
            aria-label={placeholder} placeholder={placeholder}
            className={cn('text-xs', isMap && 'border-slate-200/50 dark:border-slate-700/40')} />
        </div>
        {activeFilters.length > 0 ? (
          <div
            role="group"
            aria-label={u('tracking.activeFilters', 'Active filters')}
            className={cn(filterSummaryClass, 'order-last flex basis-full @min-[55rem]:order-none @min-[55rem]:max-w-fit @min-[55rem]:flex-[1_1_12rem]')}
          >
            <span className="shrink-0 text-[10px] font-bold text-slate-500">{u('tracking.activeFilters', 'Active filters')}:</span>
            <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto [scrollbar-width:thin]">
              {activeFilters.map(filter => (
                <button
                  key={filter.key}
                  type="button"
                  onClick={filter.clear}
                  className="flex h-5 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full bg-sky-50 px-2 font-bold text-sky-600 hover:bg-sky-100 dark:bg-sky-950/30 dark:text-sky-300"
                >
                  {filter.label}<X className="h-3 w-3" />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={clearFilters}
              aria-label={clearLabel}
              title={clearLabel}
              className="flex h-5 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full bg-rose-50 px-2 font-bold text-rose-600 hover:bg-rose-100 dark:bg-rose-950/30 dark:text-rose-300"
            >
              <Trash2 className="h-3 w-3" />{clearLabel}
            </button>
          </div>
        ) : (
          <span className={cn(filterSummaryClass, 'hidden shrink-0 font-bold text-slate-400 @min-[55rem]:flex')}>
            {u('tracking.noActiveFilters', 'No active filters')}
          </span>
        )}
        <div className="ml-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-3 @min-[55rem]:ml-0">
          <HeaderButton
            variant="outline"
            onClick={toggleFilters}
            aria-expanded={filtersOpen}
            aria-label={filterLabel}
            title={filterLabel}
            className="max-sm:w-9 max-sm:px-0"
          >
            <Filter /><span className="hidden sm:inline">{filterLabel}</span>
          </HeaderButton>
          {layoutControls}
        </div>
      </div>
    </Card>
  );
}
