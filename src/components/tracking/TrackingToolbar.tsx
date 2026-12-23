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
  return (
    <Card
      contentClassName="p-0"
      className={cn(
        'overflow-visible shadow-none',
        isMap && 'pointer-events-auto border-white/60 bg-white/25 shadow-md shadow-slate-900/10 backdrop-blur-md dark:border-white/10 dark:bg-slate-900/25',
      )}
    >
      <div className="@container flex flex-wrap items-center gap-2 px-3 py-2">
        <div className="relative min-w-0 flex-1 sm:min-w-44 sm:max-w-80">
          <TextField icon={Search} value={query} onChange={event => setQuery(event.target.value)}
            aria-label={placeholder} placeholder={placeholder}
            className={cn('text-xs', isMap && 'border-slate-200/50 dark:border-slate-700/40')} />
        </div>
        {activeFilters.length > 0 ? (
          <div
            role="group"
            aria-label={u('tracking.activeFilters', 'Active filters')}
            className="order-last flex h-9 min-w-0 basis-full items-center gap-2 rounded-xl bg-slate-50 px-2 dark:bg-slate-950/60 @min-[66rem]:order-none @min-[66rem]:ml-auto @min-[66rem]:max-w-fit @min-[66rem]:flex-[1_1_14rem]"
          >
            <span className="shrink-0 text-[10px] font-bold text-slate-500">{u('tracking.activeFilters', 'Active filters')}:</span>
            <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto [scrollbar-width:thin]">
              {activeFilters.map(filter => (
                <button
                  key={filter.key}
                  type="button"
                  onClick={filter.clear}
                  className="flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-sky-600 hover:bg-sky-100 dark:bg-sky-950/30 dark:text-sky-300"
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
              className="flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-600 hover:bg-rose-100 dark:bg-rose-950/30 dark:text-rose-300"
            >
              <Trash2 className="h-3 w-3" />{clearLabel}
            </button>
          </div>
        ) : (
          <span className="ml-auto hidden h-9 items-center rounded-xl bg-slate-50 px-3 text-[10px] font-bold text-slate-400 dark:bg-slate-950/60 @min-[55rem]:flex">
            {u('tracking.noActiveFilters', 'No active filters')}
          </span>
        )}
        <HeaderButton
          variant="outline"
          onClick={toggleFilters}
          aria-expanded={filtersOpen}
          aria-label={filterLabel}
          title={filterLabel}
          className={cn('ml-auto max-sm:w-9 max-sm:px-0', activeFilters.length ? '@min-[66rem]:ml-0' : '@min-[55rem]:ml-0')}
        >
          <Filter /><span className="hidden sm:inline">{filterLabel}</span>
        </HeaderButton>
        {layoutControls}
      </div>
    </Card>
  );
}
