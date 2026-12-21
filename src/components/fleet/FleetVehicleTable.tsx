import { Building2, Handshake, Map as MapIcon, Plane, Settings, Ship, Truck } from 'lucide-react';
import { trFuelType, trVehicleStatus, ui } from '../../i18n';
import { cn } from '../../lib/cn';
import type { Language } from '../../types';
import { Card } from '../ui/Card';
import { TableText } from '../ui/DataTable';
import { RecordTable, type RecordColumn } from '../ui/RecordTable';
import { StatusBadge } from '../ui/StatusBadge';
import { capacityUsedPercent, type FleetLoadTotals } from './FleetCapacitySlider';
import { fleetCopy, statusKey } from './fleetCopy';
import { VehicleIllustration } from './VehicleIllustration';

export const vehicleTypeIcon = { truck: Truck, aircraft: Plane, ship: Ship };
export type TransportType = keyof typeof vehicleTypeIcon;
const actionColumn = 'sm:sticky right-0 z-10 w-px bg-white shadow-[-8px_0_12px_-8px_rgba(15,23,42,0.12)] dark:bg-slate-900 dark:shadow-[-8px_0_12px_-8px_rgba(0,0,0,0.45)]';

export type FleetVehicle = {
  id: string;
  transportType: TransportType;
  systemName: string;
  model: string;
  plate: string;
  status: 'Active' | 'Maintenance' | 'Idle';
  fuel: string;
  fuelType: string;
  trailer: string;
  tailLift: string;
  nextService: string;
  location: [number, number];
  category: string;
  bodyType: string;
  capacity: string;
  volume: string;
  configuration: string;
  capacityKg: number;
  volumeM3: number;
  ownershipType: string;
  companyId?: string;
  companyName?: string;
  /** Someone else's truck, listed because it is carrying one of this company's loads right now. */
  external?: boolean;
  source?: Record<string, unknown>;
};

type Props = {
  lang: Language;
  vehicles: FleetVehicle[];
  vehicleLoads: FleetLoadTotals | null;
  showCompany: boolean;
  isWorkshop: boolean;
  companies: ReadonlyArray<{ id: number }>;
  openVehicle: (company: number, id: number) => void;
  openVehicleLog: (section: 'handovers', company: number, id: number) => void;
  setMapVehicle: (vehicle: FleetVehicle) => void;
  openEditVehicle: (vehicle: FleetVehicle) => void;
};

export function FleetVehicleTable({
  lang, vehicles, vehicleLoads, showCompany, isWorkshop, companies,
  openVehicle, openVehicleLog, setMapVehicle, openEditVehicle,
}: Props) {
  const t = fleetCopy(lang);
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const accessibleCompanies = new Set(companies.map(company => company.id));
  const canOpenDetail = (v: FleetVehicle) => !v.external && accessibleCompanies.has(Number(v.companyId));

  const columns: RecordColumn<FleetVehicle>[] = [
    {
      key: 'systemName',
      header: u('fleet.table.vehicle', 'Vehicle'),
      render: v => {
        const Icon = vehicleTypeIcon[v.transportType];
        const preview = v.transportType === 'truck' && v.source ? (
          <VehicleIllustration compact vehicle={v.source} label={t('Generički prikaz vozila')} />
        ) : (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
            <Icon className="h-4 w-4 text-slate-500" />
          </div>
        );
        return (
          <div className="flex items-center gap-2">
            <div className={cn('shrink-0', showCompany && 'hidden sm:block')}>{preview}</div>
            <div className="min-w-0 leading-4">
              {canOpenDetail(v) ? (
                <button type="button" title={v.systemName} className="block max-w-36 cursor-pointer truncate text-left font-bold text-primary hover:underline sm:max-w-60"
                  onClick={() => openVehicle(Number(v.companyId), Number(v.id))}>
                  {v.systemName}
                </button>
              ) : (
                <TableText className="max-w-36 font-bold dark:text-white sm:max-w-60">{v.systemName}</TableText>
              )}
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <TableText className="max-w-36 sm:max-w-40">{v.model}</TableText>
                {v.external && (
                  <StatusBadge icon={Handshake} tone="info" className="text-[10px] uppercase">
                    {u('fleet.partnerVehicle', 'Partner vehicle')}
                    {v.source?.owner && typeof v.source.owner === 'object' ? ` · ${String((v.source.owner as Record<string, unknown>).name || '')}` : ''}
                  </StatusBadge>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
  ];

  if (showCompany) {
    columns.push({
      key: 'companyName',
      header: u('fleet.table.company', 'Company'),
      render: v => (
        <span className="flex items-center gap-1.5 text-xs font-semibold text-primary">
          <Building2 className="h-3.5 w-3.5 shrink-0" />
          <TableText className="max-w-40 sm:max-w-48">{v.companyName || u('fleet.noCompany', 'No company')}</TableText>
        </span>
      ),
    });
  }

  columns.push(
    { key: 'plate', header: u('fleet.table.licensePlate', 'Registry / Plate'), className: 'text-slate-500 [&_span]:font-mono' },
    { key: 'fuelType', header: u('fleet.table.fuelType', 'Fuel Type'), className: 'text-slate-500', render: v => trFuelType(lang, v.fuelType) },
    { key: 'trailer', header: u('fleet.table.trailer', 'Trailer'), className: 'text-slate-500' },
    { key: 'tailLift', header: u('fleet.table.tailLift', 'Tail Lift'), className: 'text-slate-500' },
    {
      key: 'status',
      header: u('fleet.table.status', 'Status'),
      render: v => {
        const statusLabel = statusKey[String(v.source?.status || '').toLowerCase()];
        return (
          <StatusBadge
            tone={v.status === 'Active' ? 'ok' : v.status === 'Maintenance' ? 'warn' : 'muted'}
            className="text-[10px] uppercase"
          >
            {statusLabel ? t(statusLabel) : trVehicleStatus(lang, v.status)}
          </StatusBadge>
        );
      },
    },
    {
      key: 'capacity',
      header: u('tracking.capacity', 'Capacity'),
      className: 'text-slate-500',
      render: v => (
        <>
          <p className="font-bold text-slate-700 dark:text-slate-200">{v.capacity}</p>
          <p className="text-xs">{v.volume}</p>
        </>
      ),
    },
    {
      key: 'utilisation',
      header: u('tracking.utilisation', 'Utilisation'),
      render: v => {
        const carried = vehicleLoads ? vehicleLoads[v.id] ?? { weightKg: 0, loads: 0 } : null;
        const percentage = capacityUsedPercent(carried?.weightKg, v.capacityKg);
        const fill = percentage ?? 0;
        return (
          <div className="min-w-[120px]">
            <div className="flex items-center gap-2">
              <div className="h-1.5 max-w-[70px] flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={cn('h-full rounded-full', fill >= 90 ? 'bg-red-500' : fill >= 70 ? 'bg-amber-500' : 'bg-primary')}
                  style={{ width: `${fill}%` }}
                />
              </div>
              <span className="text-xs font-bold dark:text-white">{percentage === null ? '—' : `${percentage}%`}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {carried ? `${carried.weightKg.toLocaleString()} kg · ${carried.loads} ${u('tracking.activeLoads', 'active loads')}` : '—'}
            </p>
          </div>
        );
      },
    },
    {
      key: 'fuel',
      header: u('fleet.table.fuelLevel', 'Fuel Level'),
      render: v => (
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden max-w-[60px]">
            <div
              className={cn('h-full rounded-full', parseInt(v.fuel, 10) < 30 ? 'bg-red-500' : 'bg-primary')}
              style={{ width: v.fuel }}
            />
          </div>
          <span className="text-xs font-bold dark:text-white">{v.fuel}</span>
        </div>
      ),
    },
    { key: 'nextService', header: u('fleet.table.nextService', 'Next Service'), className: 'text-slate-500' },
    {
      key: 'actions',
      header: u('Action', 'Action'),
      className: actionColumn,
      render: v => {
        const company = Number(v.companyId);
        return (
          <div className="flex w-max gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setMapVehicle(v)}
              title={u('fleet.openVehicleMap', 'Open vehicle map')}
              aria-label={u('fleet.openVehicleMap', 'Open vehicle map')}
              className="cursor-pointer rounded-lg bg-slate-100 p-2 transition hover:text-primary dark:bg-slate-800"
            >
              <MapIcon className="w-4 h-4" />
            </button>
            {canOpenDetail(v) && !isWorkshop && (
              <button type="button" title={t('Primopredaje')} aria-label={t('Primopredaje')}
                onClick={() => openVehicleLog('handovers', company, Number(v.id))}
                className="cursor-pointer rounded-lg bg-slate-100 p-2 hover:text-primary dark:bg-slate-800">
                <Handshake className="h-4 w-4" />
              </button>
            )}
            {/* A partner's truck can be followed here, not edited. */}
            {!v.external && (
              <button
                type="button"
                onClick={() => openEditVehicle(v)}
                title={u('fleet.editVehicleTitle', 'Edit vehicle')}
                aria-label={u('fleet.editVehicleTitle', 'Edit vehicle')}
                className="cursor-pointer rounded-lg bg-slate-100 p-2 transition hover:text-primary dark:bg-slate-800"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      },
    },
  );

  return (
    <Card className="isolate shadow-none [&_tbody_tr:hover_td]:bg-slate-50 dark:[&_tbody_tr:hover_td]:bg-slate-800" contentClassName="p-0">
      <RecordTable
        columns={columns}
        rows={vehicles}
        empty={u('fleet.archive.noVehicles', 'No vehicles found.')}
      />
    </Card>
  );
}
