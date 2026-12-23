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
export type PageHeaderTone = 'primary' | 'orange' | 'violet' | 'emerald' | 'amber' | 'rose' | 'slate';

export type PageHeaderStat = {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  /** Tailwind background + text classes for the tile icon, e.g. 'bg-sky-500/10 text-sky-500'. */
  tone?: string;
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
export const HeaderStatCard = ({ label, value, icon, tone, className, description, onClick, selected }: HeaderStatCardProps) => (
  <CompactCard icon={icon} tone={tone || 'bg-primary/10 text-primary'} className={className} onClick={onClick} selected={selected}>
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
  tone?: PageHeaderTone;
  /** Controls rendered before the icon and title - quick toggles that belong to the whole page. */
  leading?: ReactNode;
  /** Chip rendered left of the actions - status, counters, "live" indicators. */
  badge?: ReactNode;
  actions?: ReactNode;
  filters?: PageHeaderFilter[];
  /** Rendered right-aligned on the filter row - counters, "live" indicators. */
  filtersAside?: ReactNode;
  activeFilter?: string | number;
  onFilterChange?: (id: string | number) => void;
  stats?: PageHeaderStat[];
  className?: string;
};

const TONES: Record<PageHeaderTone, { shell: string; icon: string; chip: string; activeChip: string }> = {
  primary: {
    shell: 'border-sky-100 from-white via-sky-50 to-cyan-50 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-sky-950',
    icon: 'bg-primary',
    chip: 'border-sky-200 bg-white/70 dark:border-white/10 dark:bg-white/5',
    activeChip: 'border-primary bg-primary',
  },
  orange: {
    shell: 'border-orange-100 from-white via-orange-50 to-amber-50 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-amber-950',
    icon: 'bg-orange-500',
    chip: 'border-orange-200 bg-white/70 dark:border-white/10 dark:bg-white/5',
    activeChip: 'border-orange-500 bg-orange-500',
  },
  violet: {
    shell: 'border-violet-100 from-white via-violet-50 to-fuchsia-50 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-violet-950',
    icon: 'bg-violet-500',
    chip: 'border-violet-200 bg-white/70 dark:border-white/10 dark:bg-white/5',
    activeChip: 'border-violet-500 bg-violet-500',
  },
  emerald: {
    shell: 'border-emerald-100 from-white via-emerald-50 to-teal-50 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950',
    icon: 'bg-emerald-500',
    chip: 'border-emerald-200 bg-white/70 dark:border-white/10 dark:bg-white/5',
    activeChip: 'border-emerald-500 bg-emerald-500',
  },
  amber: {
    shell: 'border-amber-100 from-white via-amber-50 to-yellow-50 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-amber-950',
    icon: 'bg-amber-500',
    chip: 'border-amber-200 bg-white/70 dark:border-white/10 dark:bg-white/5',
    activeChip: 'border-amber-500 bg-amber-500',
  },
  rose: {
    shell: 'border-rose-100 from-white via-rose-50 to-pink-50 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-rose-950',
    icon: 'bg-rose-500',
    chip: 'border-rose-200 bg-white/70 dark:border-white/10 dark:bg-white/5',
    activeChip: 'border-rose-500 bg-rose-500',
  },
  slate: {
    shell: 'border-slate-200 from-white via-slate-50 to-slate-100 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800',
    icon: 'bg-slate-700',
    chip: 'border-slate-200 bg-white/70 dark:border-white/10 dark:bg-white/5',
    activeChip: 'border-slate-700 bg-slate-700',
  },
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
  tone = 'primary',
  leading,
  badge,
  actions,
  filters,
  filtersAside,
  activeFilter,
  onFilterChange,
  stats,
  className,
}: PageHeaderProps) => {
  const palette = TONES[tone];
  const columns = STAT_COLUMNS[Math.min(8, Math.max(1, stats?.length ?? 1))];

  const heading = (
      <section className={cn('flex min-h-15 flex-wrap justify-between', cover
        ? 'items-end gap-3 px-4 pb-4 sm:px-5'
        : cn('items-center gap-2 rounded-2xl border bg-gradient-to-r px-3 py-2', palette.shell))}>
        <div className={cn('flex min-w-0 items-center gap-3', cover && 'flex-1 basis-64 sm:gap-4')}>
          {leading && <div className={cn('flex shrink-0 items-center gap-2', cover && 'relative -mt-10 self-start')}>{leading}</div>}
          {Icon && (
            <IconTile className={cn('size-9 rounded-xl text-white', palette.icon)}>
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
        {(badge || actions) && (
          <div className={cn('flex min-w-0 max-w-full flex-wrap items-center gap-1.5', cover && 'ml-auto')}>
            {badge && <div className={cn('flex items-center gap-2 rounded-xl border px-3 py-1.5', palette.chip)}>{badge}</div>}
            {actions}
          </div>
        )}
      </section>
  );

  return (
    <div className={cn('min-w-0 space-y-2', className)}>
      {cover ? <Card className="shadow-none" contentClassName="p-0">{cover}{heading}</Card> : heading}

      {((filters && filters.length > 1) || filtersAside) && (
        <div className="flex min-w-0 items-center gap-2">
          {filters && filters.length > 1 && (
            <HorizontalScrollMenu
              ariaLabel={typeof title === 'string' ? title : 'Sections'}
              activeTab={String(activeFilter ?? '')}
              className="flex-1"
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
                    'max-w-[240px] shrink-0 cursor-pointer truncate rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors',
                    filter.id === activeFilter
                      ? cn(palette.activeChip, 'text-white')
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
                  )}
                >
                  {filter.label}{filter.count === undefined ? '' : ` (${filter.count})`}
                </button>
              ))}
            </HorizontalScrollMenu>
          )}
          {filtersAside && <div className="flex shrink-0 items-center">{filtersAside}</div>}
        </div>
      )}

      {stats && stats.length > 0 && (
        <section className={cn('grid gap-2', columns)}>
          {stats.map((metric) => (
            <HeaderStatCard key={metric.label} {...metric} />
          ))}
        </section>
      )}
    </div>
  );
};
