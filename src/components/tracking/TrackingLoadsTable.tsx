import type { Language, Package } from '../../types';
import { trPackageStatus, ui } from '../../i18n';
import { Card } from '../ui/Card';
import { RecordTable, type RecordColumn } from '../ui/RecordTable';
import { StatusBadge } from '../ui/StatusBadge';

export function TrackingLoadsTable({ lang, rows, loading, onOpen }: {
  lang: Language; rows: Package[]; loading: boolean; onOpen: (id: string) => void;
}) {
  const t = (key: string, fallback: string) => ui(lang, key, fallback);
  const columns: RecordColumn<Package>[] = [
    { key: 'trackingNumber', header: t('Track no.', 'Track no.'), render: row =>
      <button type="button" className="font-mono font-bold text-primary"
        onClick={event => { event.stopPropagation(); onOpen(row.id); }}>{row.trackingNumber || row.bookingReference || `#${row.id}`}</button> },
    { key: 'origin', header: t('tracking.origin', 'Pickup') },
    { key: 'destination', header: t('tracking.destination', 'Delivery') },
    { key: 'addedDate', header: t('tracking.date', 'Date') },
    { key: 'carrier', header: t('tracking.carrier', 'Carrier') },
    { key: 'totalAmount', header: t('tracking.price', 'Price'), align: 'right' },
    { key: 'cargoType', header: t('tracking.cargoType', 'Cargo type') },
    { key: 'status', header: t('common.status', 'Status'), render: row =>
      <StatusBadge tone={row.status === 'Cancelled' ? 'bad' : row.status === 'Finished' || row.status === 'Received' ? 'ok' : 'info'}>
        {trPackageStatus(lang, row.status)}
      </StatusBadge> },
  ];
  return <Card className="mt-4 shadow-none" contentClassName="p-0">
    <RecordTable columns={columns} rows={rows} loading={loading} minWidth="min-w-[780px]"
      empty={t('tracking.noPackagesFound', 'No tracking items found for this filter.')} onRowClick={row => onOpen(row.id)} />
  </Card>;
}
