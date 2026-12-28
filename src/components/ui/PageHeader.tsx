import { IconTile } from './IconTile';
import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';

import { cn } from '../../lib/cn';
import { Card } from './Card';
import { CompactCard } from './CompactCard';
import { HorizontalScrollMenu } from './HorizontalScrollMenu';

// The page header every screen opens with: a tinted title bar, an optional row of scope filters,
// and an optional row of KPI tiles. It was factored out of the warehouse dashboard, which is where
// all three parts appear at once - most screens only need the title bar.
export type PageHeaderStat = {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
};

export type PageHeaderFilter = {
  id: string | number;
  label: string;
  count?: number;
};

type HeaderStatCardProps = PageHeaderStat & {
  className?: string;
  description?: ReactNode;
  onClick?: () => void;
  selected?: boolean;
};

// A header metric is also useful in dashboard bodies. Keeping the compact tile in one component
// prevents command-center screens from drifting back to larger, one-off KPI cards.
export const HeaderStatCard = ({ label, value, icon, className, description, onClick, selected }: HeaderStatCardProps) => (
  <CompactCard icon={icon} tone="bg-primary/10 text-primary" className={className} onClick={onClick} selected={selected}>
    <div className="truncate text-[9px] font-black uppercase leading-3 tracking-wide text-slate-500 dark:text-slate-400" title={label}>{label}</div>
    <div className="mt-0.5 text-base font-black leading-none tabular-nums text-slate-950 [overflow-wrap:anywhere] dark:text-white">{value}</div>
    {description && <div className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">{description}</div>}
  </CompactCard>
);

type PageHeaderProps = {
  icon?: LucideIcon;
  /** Optional full-width artwork above the title, with the leading avatar overlapping its edge. */
  cover?: ReactNode;
  /** Usually text; a page may pass an inline input to make its title editable. */
  title: ReactNode;
  subtitle?: ReactNode;
  subtitleIcon?: LucideIcon;
  /** Controls rendered before the icon and title - quick toggles that belong to the whole page. */
  leading?: ReactNode;
  actions?: ReactNode;
  filters?: PageHeaderFilter[];
  /** Additional controls rendered alongside the scope tabs. */
  filtersAside?: ReactNode;
  /** Actions displayed at the end of the filter row. */
  filterActions?: ReactNode;
  activeFilter?: string | number;
  onFilterChange?: (id: string | number) => void;
  stats?: PageHeaderStat[];
  className?: string;
};

// Tailwind only ships classes it can see in the source, so the column counts are spelled out
// rather than interpolated.
const STAT_COLUMNS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-2 lg:grid-cols-4',
  5: 'grid-cols-2 lg:grid-cols-3 xl:grid-cols-5',
  6: 'grid-cols-2 lg:grid-cols-3 xl:grid-cols-6',
  7: 'grid-cols-2 lg:grid-cols-4 xl:grid-cols-7',
  8: 'grid-cols-2 lg:grid-cols-4 xl:grid-cols-8',
};

export const PageHeader = ({
  icon: Icon,
  cover,
  title,
  subtitle,
  subtitleIcon: SubtitleIcon,
  leading,
  actions,
  filters,
  filtersAside,
  filterActions,
  activeFilter,
  onFilterChange,
  stats,
  className,
}: PageHeaderProps) => {
  const columns = STAT_COLUMNS[Math.min(8, Math.max(1, stats?.length ?? 1))];

  const heading = (
      <section className={cn(
        'flex min-h-15 flex-wrap justify-between bg-gradient-to-r from-white via-primary/5 to-primary/10 dark:bg-slate-900 dark:from-slate-900 dark:via-primary/5 dark:to-primary/10',
        cover
          ? 'items-end gap-3 px-4 pb-4 sm:px-5'
          : 'items-center gap-3 rounded-2xl border border-primary/15 px-3 py-2 dark:border-primary/20',
      )}>
        <div className={cn('flex min-w-0 items-center gap-3', cover && 'flex-1 basis-64 sm:gap-4')}>
          {leading && <div className={cn('flex shrink-0 items-center gap-2', cover && 'relative -mt-10 self-start')}>{leading}</div>}
          {Icon && (
            <IconTile className="size-9 rounded-xl bg-primary text-white">
              <Icon className="h-4 w-4" />
            </IconTile>
          )}
          <div className={cn('min-w-0', cover && 'pt-2')}>
            <h1 className={cn('font-black leading-tight text-slate-900 dark:text-white', cover ? 'text-xl [overflow-wrap:anywhere]' : 'truncate text-base')}>{title}</h1>
            {subtitle && (
              <p className={cn('mt-0.5 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400', cover ? 'flex-wrap gap-x-4' : 'truncate')}>
                {SubtitleIcon && <SubtitleIcon className="h-3 w-3 shrink-0" />}
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {actions && (
          <div className={cn('flex min-w-0 max-w-full flex-wrap items-center gap-3', cover && 'ml-auto')}>
            {actions}
          </div>
        )}
      </section>
  );

  return (
    <div data-page-header className={cn('min-w-0 space-y-3', className)}>
      {cover ? <Card className="shadow-none" contentClassName="p-0">{cover}{heading}</Card> : heading}

      {((filters && filters.length > 1) || filtersAside || filterActions) && (
        <div className={cn('flex min-w-0 items-center gap-3', filterActions && 'flex-wrap')}>
          {filters && filters.length > 1 && (
            <HorizontalScrollMenu
              ariaLabel={typeof title === 'string' ? title : 'Sections'}
              activeTab={String(activeFilter ?? '')}
              className={cn('flex-1', filterActions && 'basis-36 max-sm:basis-full')}
            >
              {filters.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={filter.id === activeFilter}
                  title={filter.label}
                  onClick={() => onFilterChange?.(filter.id)}
                  className={cn(
                    'h-7 max-w-[240px] shrink-0 cursor-pointer truncate rounded-lg border px-3 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
                    filter.id === activeFilter
                      ? 'border-primary bg-primary text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
                  )}
                >
                  {filter.label}{filter.count === undefined ? '' : ` (${filter.count})`}
                </button>
              ))}
            </HorizontalScrollMenu>
          )}
          {filtersAside && <div className="flex shrink-0 items-center">{filtersAside}</div>}
          {filterActions && <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">{filterActions}</div>}
        </div>
      )}

      {stats && stats.length > 0 && (
        <section className={cn('grid gap-3', columns)}>
          {stats.map((metric) => (
            <HeaderStatCard key={metric.label} {...metric} />
          ))}
        </section>
      )}
    </div>
  );
};
