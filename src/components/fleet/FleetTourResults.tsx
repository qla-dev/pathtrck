import type { ReactNode } from 'react';
import { CalendarDays, Clock3, Gauge, Package, Truck, UserRound, Warehouse } from 'lucide-react';
import type { Language } from '../../types';
import { formatDate } from '../../lib/dates';
import { cn } from '../../lib/cn';
import { TrackingCard, TrackingCards, TrackingMetric, TrackingRoute, TrackingTable } from '../tracking/TrackingResults';
import { TableText } from '../ui/DataTable';
import type { RecordColumn } from '../ui/RecordTable';
import { StatusBadge } from '../ui/StatusBadge';
import type { FleetRow } from './FleetOperationsPanel';
import { fleetCopy } from './fleetCopy';

type Props = {
  lang: Language;
  rows: FleetRow[];
  loading: boolean;
  layout: 'table' | 'grid' | 'list';
  onOpen: (row: FleetRow) => void;
  actions?: (row: FleetRow) => ReactNode;
  statusBadge: (status: string) => ReactNode;
};

function sourceData(row: FleetRow) {
  if (typeof row.source_data !== 'string') return row.source_data ?? {};
  try { return JSON.parse(row.source_data) ?? {}; } catch { return {}; }
}

export function FleetTourResults({ lang, rows, loading, layout, onOpen, actions, statusBadge }: Props) {
  const t = fleetCopy(lang);
  const date = (row: FleetRow) => formatDate(row.service_date + 'T12:00:00', lang);
  const driver = (row: FleetRow) => row.driver_name || row.source_driver_name;
  const driverLabel = (row: FleetRow) => t(!row.driver_name && row.source_driver_name ? 'Prijedlog vozača' : 'Vozač');
  const loadCount = (row: FleetRow) => row.load_count ?? row.loads?.length ?? '—';
  const wideActions = actions && rows.some(row => row.status === 'locked' || row.partner_url);
  const columns: RecordColumn<FleetRow>[] = [
    { key: 'tour_code', header: t('ID ture'), className: 'w-20 2xl:w-28', render: row => (
      <button type="button" className="block max-w-full font-mono font-bold text-primary"
        onClick={event => { event.stopPropagation(); onOpen(row); }}>
        <TableText>{row.tour_code}</TableText>
      </button>
    ) },
    { key: 'service_date', header: t('Datum'), className: 'w-24 2xl:w-28', render: date },
    { key: 'depot_name', header: t('Depo i grad'), className: 'w-28 2xl:w-32' },
    { key: 'partner', header: t('Partner'), className: 'w-20 2xl:w-28' },
    { key: 'driver_name', header: t('Vozač'), render: row => (
      <div className="min-w-0">
        <TableText>{driver(row) || '—'}</TableText>
        {!row.driver_name && row.source_driver_name && <span className="block truncate text-[10px] text-slate-500">{driverLabel(row)}</span>}
      </div>
    ) },
    { key: 'plate', header: t('Tablice'), className: 'w-24 2xl:w-28', render: row => row.plate || row.selected_plate },
    { key: 'load_count', header: t('Tereti'), align: 'right', className: 'w-16 2xl:w-20', render: loadCount },
    { key: 'status', header: t('Status'), className: 'w-36', render: row => statusBadge(row.status) },
  ];
  if (actions) columns.push({ key: 'actions', header: t('Akcije'), align: 'right',
    className: cn('[&>div]:justify-end [&>div]:py-1.5', wideActions ? 'w-[360px]' : 'w-56'), render: actions });

  if (layout === 'table') return (
    <TrackingTable columns={columns} rows={rows} loading={loading} empty={t('Nema zapisa.')} onOpen={onOpen}
      minWidth={cn('table-fixed [&_th]:truncate', wideActions ? 'min-w-[1152px]' : 'min-w-[1008px]')} />
  );

  return (
    <TrackingCards layout={layout} loading={loading} empty={rows.length ? undefined : t('Nema zapisa.')}>
      {rows.map(row => {
        const source = sourceData(row);
        return (
          <TrackingCard key={row.id} onOpen={() => onOpen(row)} actions={actions?.(row)}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <span title={row.tour_code} className="min-w-0 truncate font-mono text-sm font-bold text-primary">{row.tour_code}</span>
              <div className="flex max-w-[75%] flex-wrap items-center justify-end gap-2">
                <StatusBadge icon={Package} tone="muted" className="text-[10px] uppercase">{t('Tereti')} · {loadCount(row)}</StatusBadge>
                {statusBadge(row.status)}
              </div>
            </div>
            <p className="truncate font-bold dark:text-white">{row.partner || '—'}</p>
            <p className="mt-1 truncate text-[11px] font-semibold text-slate-400">{source.service_type || t('Dnevne ture')}</p>
            <TrackingRoute
              from={<><Warehouse className="h-3.5 w-3.5 shrink-0" /><span className="truncate text-xs font-bold">{row.depot_name}</span></>}
              to={<><CalendarDays className="h-3.5 w-3.5 shrink-0" /><span className="truncate text-xs font-bold">{date(row)}</span></>}
            />
            <div className={cn('mt-3 grid gap-2 border-t border-slate-100 pt-3 dark:border-slate-800',
              source.progress ? '@min-[18rem]:grid-cols-2 @min-[44rem]:grid-cols-4' : '@min-[32rem]:grid-cols-3')}>
              <TrackingMetric icon={UserRound} label={driverLabel(row)} tone="text-sky-500" value={driver(row)} />
              <TrackingMetric icon={Truck} label={t('Tablice')} tone="text-violet-500" value={row.plate || row.selected_plate} />
              <TrackingMetric icon={Clock3} label={t('Planirani polazak')} tone="text-primary" value={source.departure} />
              {source.progress && <TrackingMetric icon={Gauge} label={t('Napredak rute')} tone="text-emerald-500" value={source.progress} />}
            </div>
          </TrackingCard>
        );
      })}
    </TrackingCards>
  );
}
