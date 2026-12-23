import type { ReactNode } from 'react';
import { ChevronRight, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Card } from '../ui/Card';
import { RecordTable, type RecordColumn } from '../ui/RecordTable';

type CardLayout = 'list' | 'grid';

const TrackingCardsSkeleton = ({ layout }: { layout: CardLayout }) => (
  <div className={cn('mt-3 animate-pulse gap-3', layout === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3' : 'flex flex-col')}>
    {Array.from({ length: 6 }, (_, index) => (
      <Card key={index} className="min-h-52 shadow-none" contentClassName="p-4">
        <div className="flex justify-between">
          <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-6 w-24 rounded-full bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="mt-5 h-5 w-2/3 rounded bg-slate-200 dark:bg-slate-700" />
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="h-10 rounded-xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-10 rounded-xl bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="mt-5 h-14 rounded-xl bg-slate-100 dark:bg-slate-800" />
      </Card>
    ))}
  </div>
);

export function TrackingTable<T extends Record<string, any>>({ rows, columns, loading, empty, onOpen, minWidth }: {
  rows: T[];
  columns: RecordColumn<T>[];
  loading: boolean;
  empty: string;
  onOpen: (row: T) => void;
  minWidth: string;
}) {
  return (
    <Card className="mt-3 shadow-none" contentClassName="p-0">
      <RecordTable stickyHeader columns={columns} rows={rows} loading={loading}
        minWidth={minWidth} empty={empty} onRowClick={onOpen} />
    </Card>
  );
}

export function TrackingCards({ layout, loading, empty, children }: {
  layout: CardLayout; loading: boolean; empty?: string; children: ReactNode;
}) {
  if (loading) return <TrackingCardsSkeleton layout={layout} />;
  if (empty) return <div className="mt-3 rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500 dark:border-slate-800">{empty}</div>;
  return (
    <div className={cn('mt-3', layout === 'list' ? 'space-y-3' : 'grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3')}>
      {children}
    </div>
  );
}

export function TrackingCard({ onOpen, children, actions }: {
  onOpen: () => void; children: ReactNode; actions?: ReactNode;
}) {
  return (
    <Card className="min-w-0 shadow-none transition-colors hover:border-primary dark:hover:border-primary"
      contentClassName="flex h-full flex-col p-0">
      <button type="button" onClick={onOpen} className="@container flex w-full min-w-0 flex-1 cursor-pointer flex-col items-stretch p-3 text-left">
        {children}
      </button>
      {actions && <div className="mx-3 flex justify-end border-t border-slate-100 py-2 dark:border-slate-800">{actions}</div>}
    </Card>
  );
}

export function TrackingRoute({ from, to }: { from?: ReactNode; to: ReactNode }) {
  return (
    <div className={cn('mt-3 grid min-w-0 items-center gap-2', from ? 'grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]' : 'grid-cols-1')}>
      {from && <>
        <div className="flex min-w-0 items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-300">
          {from}
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
      </>}
      <div className="flex min-w-0 items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
        {to}
      </div>
    </div>
  );
}

export function TrackingMetric({ icon: Icon, tone, label, value }: {
  icon: LucideIcon; tone: string; label: string; value?: string | number | null;
}) {
  return (
    <div className="flex min-w-0 items-center gap-1.5 rounded-xl bg-slate-50 px-2 py-2 @min-[23rem]:gap-2 @min-[23rem]:px-3 dark:bg-slate-950">
      <Icon className={cn('h-4 w-4 shrink-0', tone)} />
      <div className="min-w-0">
        <p className="truncate text-[10px] font-bold uppercase text-slate-400 @min-[23rem]:tracking-wider" title={label}>{label}</p>
        <p className="truncate text-xs font-bold text-slate-700 dark:text-slate-200" title={String(value ?? '')}>{value === 0 ? 0 : value || '—'}</p>
      </div>
    </div>
  );
}
