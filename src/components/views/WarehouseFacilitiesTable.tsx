import { Activity, BadgeCheck, Ban, Clock3, Loader2, Pencil } from 'lucide-react';
import { ui } from '../../i18n';
import { cn } from '../../lib/cn';
import type { Language } from '../../types';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { TableText } from '../ui/DataTable';
import { IconSelect } from '../ui/IconSelect';
import { RecordTable, type RecordColumn } from '../ui/RecordTable';

export type WarehouseStatus = 'pending' | 'verified' | 'suspended';

export type WarehouseFacility = {
  id: number;
  name: string | null;
  city: string | null;
  country_code: string | null;
  status: string | null;
  total_capacity_pallets: number;
  occupied_pallets: number;
  available_pallets: number;
  occupancy_percent: number;
};

const occupancyRamp = (percent: number) =>
  percent >= 90
    ? { fill: 'bg-rose-500', track: 'bg-rose-100 dark:bg-rose-500/15', ink: 'text-rose-600 dark:text-rose-400' }
    : percent >= 70
      ? { fill: 'bg-amber-500', track: 'bg-amber-100 dark:bg-amber-500/15', ink: 'text-amber-600 dark:text-amber-400' }
      : { fill: 'bg-emerald-500', track: 'bg-emerald-100 dark:bg-emerald-500/15', ink: 'text-emerald-600 dark:text-emerald-400' };

type Props = {
  lang: Language;
  facilities: WarehouseFacility[];
  loading: boolean;
  editingId: number | null;
  statusSavingId: number | null;
  onStatusChange: (facility: WarehouseFacility, status: WarehouseStatus) => void;
  onShowStatus: (id: number) => void;
  onEdit: (id: number) => void;
};

export function WarehouseFacilitiesTable({
  lang, facilities, loading, editingId, statusSavingId, onStatusChange, onShowStatus, onEdit,
}: Props) {
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const columns: RecordColumn<WarehouseFacility>[] = [
    {
      key: 'name',
      header: u('warehouses.colName', 'Warehouse'),
      render: facility => (
        <TableText className="font-semibold text-slate-900 dark:text-white">{facility.name || '—'}</TableText>
      ),
    },
    {
      key: 'location',
      header: u('warehouses.colLocation', 'Location'),
      render: facility => (
        <TableText className="text-slate-500">{[facility.city, facility.country_code].filter(Boolean).join(', ') || '—'}</TableText>
      ),
    },
    {
      key: 'total_capacity_pallets',
      header: u('warehouses.colCapacity', 'Capacity'),
      render: facility => (
        <span className="text-slate-700 dark:text-slate-300">
          {facility.total_capacity_pallets.toLocaleString()} {u('warehouseView.palletsUnit', 'paleta')}
        </span>
      ),
    },
    {
      key: 'occupancy_percent',
      header: u('warehouseView.occupancy', 'Occupancy'),
      render: facility => {
        const percent = Math.max(0, Math.min(100, Number(facility.occupancy_percent) || 0));
        const ramp = occupancyRamp(percent);
        return (
          <div className="w-32">
            <div className="flex items-baseline justify-between gap-2">
              <span className={cn('text-xs font-bold tabular-nums', ramp.ink)}>{percent}%</span>
              <span className="text-[11px] tabular-nums text-slate-500">
                {facility.occupied_pallets.toLocaleString()} / {facility.total_capacity_pallets.toLocaleString()}
              </span>
            </div>
            <div
              className={cn('mt-1 h-1.5 w-full overflow-hidden rounded-full', ramp.track)}
              role="img"
              aria-label={`${u('warehouseView.occupancy', 'Occupancy')}: ${percent}%`}
            >
              <div className={cn('h-full rounded-full', ramp.fill)} style={{ width: `${percent}%` }} />
            </div>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: u('warehouses.colStatus', 'Status'),
      render: facility => (
        <div className="relative w-40">
          {statusSavingId === facility.id && <Loader2 className="pointer-events-none absolute left-3 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-primary" />}
          <IconSelect
            value={facility.status === 'active' ? 'verified' : String(facility.status || 'pending')}
            disabled={statusSavingId === facility.id}
            onChange={(next) => onStatusChange(facility, next as WarehouseStatus)}
            placeholder={u('warehouses.colStatus', 'Status')}
            ariaLabel={`${u('warehouses.changeStatus', 'Change status')}: ${facility.name || u('warehouses.colName', 'Warehouse')}`}
            icon={Clock3}
            className={statusSavingId === facility.id ? '[&_button]:pl-9' : undefined}
            options={[
              { value: 'pending', label: u('warehouses.statusPendingLabel', 'Pending'), icon: Clock3 },
              { value: 'verified', label: u('warehouses.statusVerifiedLabel', 'Verified'), icon: BadgeCheck },
              { value: 'suspended', label: u('warehouses.statusSuspendedLabel', 'Suspended'), icon: Ban },
            ]}
          />
        </div>
      ),
    },
    {
      key: 'actions',
      header: u('Action', 'Action'),
      align: 'right',
      render: facility => (
        <div className="flex items-center justify-end gap-2">
          <Button size="sm" variant="outline" onClick={() => onShowStatus(facility.id)}>
            <Activity className="mr-1.5 h-3.5 w-3.5" />{u('warehouses.colStatus', 'Status')}
          </Button>
          <Button size="sm" variant="outline" disabled={editingId === facility.id} onClick={() => onEdit(facility.id)}>
            <Pencil className="mr-1.5 h-3.5 w-3.5" />{u('warehouses.edit', 'Edit')}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Card className="shadow-none" contentClassName="p-0">
      <RecordTable
        rows={facilities}
        columns={columns}
        minWidth="min-w-[960px]"
        loading={loading && !facilities.length}
        empty={u('warehouses.empty', 'No warehouses found.')}
      />
    </Card>
  );
}
