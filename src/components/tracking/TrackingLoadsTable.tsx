import type { Language, Package } from '../../types';
import { trPackageStatus, ui } from '../../i18n';
import { formatDate } from '../../lib/dates';
import { Card } from '../ui/Card';
import { TableText } from '../ui/DataTable';
import { RecordTable, type RecordColumn } from '../ui/RecordTable';
import { StatusBadge } from '../ui/StatusBadge';
import { TrackingLocation } from './TrackingLocation';

export function TrackingLoadsTable({ lang, rows, loading, onOpen }: {
  lang: Language; rows: Package[]; loading: boolean; onOpen: (id: string) => void;
}) {
  const t = (key: string, fallback: string) => ui(lang, key, fallback);
  const columns: RecordColumn<Package>[] = [
    { key: 'trackingNumber', header: t('Track no.', 'Track no.'), className: 'w-28', render: row =>
      <button type="button" className="block max-w-full font-mono font-bold text-primary"
        onClick={event => { event.stopPropagation(); onOpen(row.id); }}>
        <TableText>{row.trackingNumber || row.bookingReference || `#${row.id}`}</TableText>
      </button> },
    { key: 'origin', header: t('home.table.pickup', 'Pickup'), render: row =>
      <TrackingLocation lang={lang} city={row.origin} countryCode={row.originCountryCode} /> },
    { key: 'destination', header: t('home.table.delivery', 'Delivery'), render: row =>
      <TrackingLocation lang={lang} city={row.destination} countryCode={row.destinationCountryCode} /> },
    { key: 'addedDate', header: t('tracking.date', 'Date'), className: 'w-28', render: row =>
      <span className="block truncate" title={formatDate(row.addedDate, lang, true)}>{formatDate(row.addedDate, lang)}</span> },
    { key: 'carrier', header: t('tracking.carrier', 'Carrier') },
    { key: 'totalAmount', header: t('tracking.price', 'Price'), align: 'right', className: 'w-28' },
    { key: 'cargoType', header: t('tracking.cargoType', 'Cargo type'), className: 'w-28' },
    { key: 'status', header: t('common.status', 'Status'), className: 'w-32', render: row =>
      <StatusBadge className="max-w-full" tone={row.status === 'Cancelled' ? 'bad' : row.status === 'Finished' || row.status === 'Received' ? 'ok' : 'info'}>
        <TableText className="min-w-0">{trPackageStatus(lang, row.status)}</TableText>
      </StatusBadge> },
  ];
  return <Card className="mt-3 shadow-none" contentClassName="p-0">
    <RecordTable stickyHeader columns={columns} rows={rows} loading={loading} minWidth="min-w-[1008px] table-fixed [&_th]:truncate"
      empty={t('tracking.noPackagesFound', 'No tracking items found for this filter.')} onRowClick={row => onOpen(row.id)} />
  </Card>;
}
