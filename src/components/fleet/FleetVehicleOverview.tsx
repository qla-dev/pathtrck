import { ChevronRight, Fuel, Handshake, Truck } from 'lucide-react';
import { trFuelType, ui } from '../../i18n';
import { cn } from '../../lib/cn';
import type { Language } from '../../types';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { StatusBadge } from '../ui/StatusBadge';
import { FleetVehicleCommand } from './FleetVehicleCommand';
import { fleetCopy } from './fleetCopy';
import { FleetInlineVehicleWorkspace } from './FleetInlineVehicleWorkspace';
import type { useFleetScope } from './FleetOperationsPanel';
import { FleetVehiclePanel } from './FleetVehiclePanel';
import { FleetVehicleSummary } from './FleetVehicleSummary';
import {
  canOpenFleetVehicle, FleetVehicleStatus, vehicleTypeIcon, type FleetVehicle, type FleetVehicleListProps,
} from './FleetVehicleTable';
import { VehicleIllustration } from './VehicleIllustration';
import { vehicleModelSpec } from './vehicleModelSpec';

function VehiclePicker({ lang, vehicles, selectedId, onSelect, showCompany }: {
  lang: Language;
  vehicles: FleetVehicle[];
  selectedId: string;
  onSelect: (id: string) => void;
  showCompany: boolean;
}) {
  const label = ui(lang, 'fleet.tabs.vehicles', 'Vehicles');
  return (
    <Card
      className="flex min-h-0 min-w-0 flex-col shadow-none"
      headerClassName="shrink-0"
      title={`${label} (${vehicles.length})`}
      icon={Truck}
      contentClassName="min-h-0 flex-1 p-0"
    >
      <ul aria-label={label} className="max-h-40 divide-y divide-slate-200 overflow-y-auto dark:divide-slate-800 @min-[42rem]:max-h-[22rem] @min-[57rem]:h-full @min-[57rem]:max-h-none @min-[57rem]:overscroll-contain">
        {vehicles.map(vehicle => {
          const Icon = vehicleTypeIcon[vehicle.transportType];
          const selected = vehicle.id === selectedId;
          return (
            <li key={vehicle.id}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onSelect(vehicle.id)}
                className={cn(
                  'flex w-full cursor-pointer items-center gap-2 border-l-2 px-2.5 py-2 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
                  selected ? 'border-primary bg-primary/10' : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800',
                )}
              >
                <span aria-hidden="true" className="flex h-9 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                  {vehicle.transportType === 'truck' && vehicle.source
                    ? <VehicleIllustration vehicle={vehicle.source} label="" compact />
                    : <Icon className="size-4 text-primary" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-slate-900 dark:text-white" title={vehicle.plate || vehicle.systemName}>
                    {vehicle.plate || vehicle.systemName}
                  </span>
                  <span className="block truncate text-xs text-slate-500 dark:text-slate-400" title={vehicle.model}>{vehicle.model}</span>
                  {showCompany && <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                    {vehicle.companyName || ui(lang, 'fleet.noCompany', 'No company')}
                  </span>}
                </span>
                {selected && <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-primary" />}
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export function FleetVehicleOverview({
  lang, vehicles, vehicleLoads, showCompany, companies, scope, onChanged,
  openVehicleLog, setMapVehicle, vehicle, onSelect, actionsTarget,
}: Pick<FleetVehicleListProps, 'lang' | 'vehicles' | 'vehicleLoads' | 'showCompany' | 'companies' | 'setMapVehicle'> & {
  scope: ReturnType<typeof useFleetScope>;
  onChanged: () => void;
  openVehicleLog: (section: 'handovers' | 'damages', company: number, id: number) => void;
  vehicle?: FleetVehicle;
  onSelect: (id: string) => void;
  actionsTarget: HTMLElement | null;
}) {
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const t = fleetCopy(lang);
  if (!vehicle) {
    return <Card className="list-fill min-h-0 flex-1 shadow-none" contentClassName="overflow-y-auto p-0">
      <EmptyState icon={Truck} title={u('fleet.noVehicles', 'No vehicles found.')} />
    </Card>;
  }

  const name = vehicle.systemName || vehicle.plate;
  const subtitle = [vehicle.plate !== name && vehicle.plate, vehicle.model && vehicle.model !== name && vehicle.model, vehicle.companyName].filter(Boolean).join(' · ');
  const company = Number(vehicle.companyId);
  const id = Number(vehicle.id);
  const detailRecord = canOpenFleetVehicle(vehicle, companies) ? vehicle.source : undefined;
  const dimensions = vehicle.source ? vehicleModelSpec(vehicle.source).recordedDimensions : [];
  const format = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 });
  const header = {
    title: <h2 className="break-words text-lg font-bold tracking-tight sm:text-xl">{name}</h2>,
    subtitle: subtitle || undefined,
    headerAction: <div className="flex flex-wrap items-center gap-1.5">
      {vehicle.external && <StatusBadge tone="info" icon={Handshake}>{u('fleet.partnerVehicle', 'Partner vehicle')}</StatusBadge>}
      <FleetVehicleStatus vehicle={vehicle} lang={lang} />
    </div>,
  };

  const command = <FleetVehicleCommand key={vehicle.id} lang={lang} vehicle={vehicle} totals={vehicleLoads} />;
  const summary = { vehicle, lang, totals: vehicleLoads, onMap: setMapVehicle };
  const basics = <>
    <dl className="grid grid-cols-2 gap-3 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
      <div>
        <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
          <Fuel aria-hidden="true" className="size-3.5" />{u('fleet.table.fuelType', 'Fuel Type')}
        </dt>
        <dd className="mt-1 break-words font-semibold">{trFuelType(lang, vehicle.fuelType)}</dd>
      </div>
      {!detailRecord && <div>
        <dt className="text-slate-500 dark:text-slate-400">{u('fleet.table.nextService', 'Next Service')}</dt>
        <dd className="mt-1 break-words font-semibold">{vehicle.nextService}</dd>
      </div>}
      {dimensions.some(value => value !== null) && <div>
        <dt className="text-slate-500 dark:text-slate-400">{t('Dužina, širina i visina')}</dt>
        <dd className="mt-1 break-words font-semibold">{dimensions.map(value => value === null ? '—' : `${format.format(value)} m`).join(' × ')}</dd>
      </div>}
    </dl>
  </>;

  return (
    <div className="grid min-w-0 items-start gap-3 @min-[42rem]:grid-cols-[minmax(12rem,0.75fr)_minmax(0,2fr)] @min-[57rem]:min-h-48 @min-[57rem]:flex-1 @min-[57rem]:grid-rows-[minmax(0,1fr)] @min-[57rem]:items-stretch @min-[57rem]:grid-cols-[minmax(11.5rem,0.9fr)_minmax(0,2.5fr)_minmax(13rem,1fr)]">
      <VehiclePicker lang={lang} vehicles={vehicles} selectedId={vehicle.id} onSelect={onSelect} showCompany={showCompany} />
      {detailRecord ? (
        <FleetInlineVehicleWorkspace
          key={vehicle.id} lang={lang} scope={scope} company={company} id={id} onChanged={onChanged}
          inlineVehicle={{
            record: detailRecord, command, header, basics, actionsTarget,
            renderSidebar: operations => <FleetVehicleSummary {...summary}>{operations}</FleetVehicleSummary>,
          }}
          onOpenLog={(section, vehicleId) => openVehicleLog(section, company, vehicleId)}
        />
      ) : <>
        <FleetVehiclePanel key={vehicle.id} lang={lang} header={header} command={command}>
          <div className="space-y-3 p-3 sm:p-4">{basics}</div>
        </FleetVehiclePanel>
        <FleetVehicleSummary {...summary} />
      </>}
    </div>
  );
}
